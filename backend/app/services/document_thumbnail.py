"""Small image of a document for the task cards (#610).

The first page of a PDF, or the image itself, shrunk to at most
``MAX_WIDTH`` x ``MAX_HEIGHT`` and encoded as WebP. It is rendered on the
first request and stored beside the documents under a key derived from the
document's ``file_path``: a new version changes the path, hence the key, so a
stale thumbnail is never read. Reading it is not a consultation of the
content: no audit entry (the route never writes to the database).
"""

from __future__ import annotations

import hashlib
import io
import logging
import os
from dataclasses import dataclass

from pdf2image import convert_from_bytes, convert_from_path
from pdf2image.exceptions import PDFInfoNotInstalledError, PDFPageCountError
from pdf2image.exceptions import PDFPopplerTimeoutError, PDFSyntaxError
from PIL import Image, UnidentifiedImageError

from app.models.document import Document
from app.services.storage.base import IStorageService

logger = logging.getLogger(__name__)

MAX_WIDTH = 320
MAX_HEIGHT = 480
WEBP_QUALITY = 70
MEDIA_TYPE = "image/webp"
# poppler renders one page; past this delay the document gets no thumbnail.
PDF_TIMEOUT_SECONDS = 20
# An image declaring more pixels than this is not decoded (decompression bomb):
# 40 Mpx is a 7,000 x 5,700 scan, far above what an office scanner produces.
MAX_SOURCE_PIXELS = 40_000_000

PDF_TYPES = {"application/pdf"}
IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/tiff",
    "image/bmp",
    "image/gif",
}
# Documents without a mime type: decided by the file extension.
EXTENSION_TYPES = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".tif": "image/tiff",
    ".tiff": "image/tiff",
    ".bmp": "image/bmp",
    ".gif": "image/gif",
}

_RENDER_ERRORS = (
    OSError,
    ValueError,
    UnidentifiedImageError,
    Image.DecompressionBombError,
    PDFInfoNotInstalledError,
    PDFPageCountError,
    PDFPopplerTimeoutError,
    PDFSyntaxError,
)


@dataclass(frozen=True)
class Thumbnail:
    content: bytes
    etag: str


def source_type(document: Document) -> str | None:
    """The type the thumbnail is rendered from, or None when it has none."""
    mime = (document.mime_type or "").lower()
    if mime in PDF_TYPES or mime in IMAGE_TYPES:
        return mime
    extension = os.path.splitext(document.file_path or "")[1].lower()
    return EXTENSION_TYPES.get(extension)


def _fingerprint(file_path: str | None) -> str:
    return hashlib.sha256((file_path or "").encode("utf-8")).hexdigest()[:32]


def fingerprint(document: Document) -> str:
    """Stable for one stored file, different for the next version (its ETag)."""
    return _fingerprint(document.file_path)


def key_for(tenant_id, document_id, file_path: str | None) -> str:
    """Where the thumbnail of one stored file of a document lives."""
    return f"thumbnails/{tenant_id}/{document_id}/{_fingerprint(file_path)}.webp"


def storage_key(document: Document) -> str:
    return key_for(document.tenant_id, document.id, document.file_path)


def etag(document: Document) -> str | None:
    """The ETag the thumbnail will carry, or None when the document has none.

    Known without reading storage, so a revalidation costs no I/O.
    """
    if not document.file_path or source_type(document) is None:
        return None
    return fingerprint(document)


def matches(if_none_match: str | None, current: str) -> bool:
    """RFC 9110 If-None-Match: ``*`` or any listed tag, weak comparison."""
    if not if_none_match:
        return False
    for tag in if_none_match.split(","):
        tag = tag.strip()
        if tag == "*" or tag.removeprefix("W/") == f'"{current}"':
            return True
    return False


def remove_stored(storage: IStorageService, keys) -> None:
    """Best-effort removal of thumbnails (purge): most files never had one."""
    for key in dict.fromkeys(keys):
        try:
            storage.delete_file(key)
        except Exception as error:  # noqa: BLE001 - the rows are gone, never fail here
            logger.warning("thumbnail not removed (%s): %s", type(error).__name__, key)


def _encode(image: Image.Image) -> bytes:
    image.thumbnail((MAX_WIDTH, MAX_HEIGHT))
    has_alpha = image.mode in ("RGBA", "LA") or "transparency" in image.info
    image = image.convert("RGBA" if has_alpha else "RGB")
    buffer = io.BytesIO()
    image.save(buffer, format="WEBP", quality=WEBP_QUALITY)
    return buffer.getvalue()


def _render_image(data: bytes) -> bytes:
    with Image.open(io.BytesIO(data)) as image:
        width, height = image.size  # read from the header, nothing decoded yet
        if width * height > MAX_SOURCE_PIXELS:
            raise ValueError(f"image of {width}x{height} px")
        image.seek(0)  # first frame of a GIF or a multi-page TIFF
        image.draft("RGB", (MAX_WIDTH, MAX_HEIGHT))  # JPEG: decode at reduced size
        return _encode(image.copy())


def _render_pdf(storage: IStorageService, file_path: str) -> bytes:
    options = {
        "first_page": 1,
        "last_page": 1,
        "size": (MAX_WIDTH, None),
        "timeout": PDF_TIMEOUT_SECONDS,
    }
    full_path = storage.get_full_path(file_path)
    if os.path.exists(full_path):
        pages = convert_from_path(full_path, **options)
    else:  # object storage: poppler reads the bytes from a pipe
        pages = convert_from_bytes(storage.get_file_content(file_path), **options)
    if not pages:
        raise ValueError("no page rendered")
    return _encode(pages[0])


def render(storage: IStorageService, document: Document, kind: str) -> bytes:
    if kind in PDF_TYPES:
        return _render_pdf(storage, document.file_path)
    data = storage.get_file_content(document.file_path)
    if not data:
        raise ValueError("stored file is missing")
    return _render_image(data)


def get_or_create(storage: IStorageService, document: Document) -> Thumbnail | None:
    """The document's thumbnail, rendered and stored on first use; None if it has none.

    Blocking (poppler, Pillow, storage I/O): call it from a worker thread.
    """
    kind = source_type(document)
    if kind is None or not document.file_path:
        return None
    key, etag = storage_key(document), fingerprint(document)
    cached = storage.get_file_content(key)
    if cached:
        return Thumbnail(content=cached, etag=etag)
    try:
        content = render(storage, document, kind)
    except _RENDER_ERRORS as error:
        # Unreadable or unsupported file: the card keeps its format tile.
        logger.info(
            "thumbnail unavailable for document %s: %s",
            document.id,
            type(error).__name__,
        )
        return None
    if not storage.write_bytes(key, content):
        logger.warning("thumbnail of document %s not stored", document.id)
    return Thumbnail(content=content, etag=etag)
