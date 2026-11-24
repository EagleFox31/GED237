"""Miniatures des documents (#610) : image réduite ou première page d'un PDF, en JPEG.

Une miniature est une donnée dérivée : elle se régénère à la demande et son cache peut
être vidé sans perte. La clé dépend de la version du fichier, donc une nouvelle version
produit une nouvelle miniature et l'ancienne n'est plus jamais servie.
"""

from __future__ import annotations

import hashlib
import io
import logging
import os
import tempfile
from typing import Optional

from PIL import Image, ImageOps

from app.core.errors.domain import ThumbnailUnavailableError

logger = logging.getLogger(__name__)

# Plus grand côté, en pixels : une carte de tâche affiche la tuile à moins de 160 px,
# 320 couvre les écrans haute densité.
MAX_SIDE = 320
JPEG_QUALITY = 75
# Au-delà, on ne lit pas le fichier pour une simple vignette (coût mémoire et temps).
MAX_SOURCE_BYTES = 50 * 1024 * 1024
# Garde contre les bombes de décompression (Pillow lève déjà à 2 × 89 Mpx).
MAX_SOURCE_PIXELS = 60_000_000
# Rendu PDF borné : un PDF piégé ne bloque pas un worker de l'API.
PDF_RENDER_TIMEOUT_S = 15

PDF_MIME = "application/pdf"
IMAGE_MIMES = frozenset(
    {"image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp", "image/tiff"}
)
MEDIA_TYPE = "image/jpeg"


def is_supported(mime_type: Optional[str]) -> bool:
    return (mime_type or "").lower() in IMAGE_MIMES | {PDF_MIME}


def cache_key(document) -> str:
    """Identité de la version servie : change avec le fichier, jamais d'une requête à l'autre."""
    raw = "|".join(
        str(part or "")
        for part in (
            document.id,
            document.current_version_id,
            document.file_path,
            document.file_size,
            MAX_SIDE,
            JPEG_QUALITY,
        )
    )
    return hashlib.sha256(raw.encode()).hexdigest()


def _to_jpeg(image: Image.Image) -> bytes:
    image = ImageOps.exif_transpose(image)
    image.thumbnail((MAX_SIDE, MAX_SIDE))
    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGBA")
        background = Image.new("RGB", image.size, "white")
        background.paste(image, mask=image.getchannel("A"))
        image = background
    elif image.mode != "RGB":
        image = image.convert("RGB")
    out = io.BytesIO()
    image.save(out, format="JPEG", quality=JPEG_QUALITY, optimize=True)
    return out.getvalue()


def _render_image(source: bytes) -> bytes:
    with Image.open(io.BytesIO(source)) as image:
        width, height = image.size
        if width * height > MAX_SOURCE_PIXELS:
            raise ThumbnailUnavailableError(
                technical_detail=f"image too large: {width}x{height}"
            )
        image.draft("RGB", (MAX_SIDE, MAX_SIDE))  # JPEG : décodage déjà réduit
        image.seek(0)  # GIF, TIFF : première image
        return _to_jpeg(image)


def _render_pdf(source: bytes) -> bytes:
    from pdf2image import convert_from_bytes

    pages = convert_from_bytes(
        source,
        first_page=1,
        last_page=1,
        size=MAX_SIDE,  # pdftoppm -scale-to : plus grand côté
        timeout=PDF_RENDER_TIMEOUT_S,
    )
    if not pages:
        raise ThumbnailUnavailableError(technical_detail="pdf rendered no page")
    return _to_jpeg(pages[0])


def render(source: bytes, mime_type: Optional[str]) -> bytes:
    """Fichier source → JPEG d'au plus MAX_SIDE px. Bloquant : appeler hors boucle async."""
    mime = (mime_type or "").lower()
    if not is_supported(mime):
        raise ThumbnailUnavailableError(technical_detail=f"unsupported mime: {mime}")
    if not source:
        raise ThumbnailUnavailableError(technical_detail="empty source")
    if len(source) > MAX_SOURCE_BYTES:
        raise ThumbnailUnavailableError(
            technical_detail=f"source too large: {len(source)}"
        )
    try:
        return _render_pdf(source) if mime == PDF_MIME else _render_image(source)
    except ThumbnailUnavailableError:
        raise
    except Exception as exc:  # fichier corrompu, format menteur, délai dépassé
        raise ThumbnailUnavailableError(
            technical_detail=f"render failed ({mime}): {type(exc).__name__}"
        ) from exc


class ThumbnailCache:
    """Cache disque des miniatures, partagé par tous les tenants : la clé inclut l'id du
    document, et la lecture n'a lieu qu'après le contrôle des droits."""

    def __init__(self, directory: Optional[str] = None) -> None:
        self.directory = directory or os.path.join(
            tempfile.gettempdir(), "ged-thumbnails"
        )

    def _path(self, key: str) -> str:
        return os.path.join(self.directory, key[:2], f"{key}.jpg")

    def get(self, key: str) -> Optional[bytes]:
        try:
            with open(self._path(key), "rb") as handle:
                return handle.read()
        except OSError:
            return None

    def put(self, key: str, data: bytes) -> None:
        """Écriture atomique ; un échec du cache n'empêche jamais de servir la miniature."""
        path = self._path(key)
        tmp = None
        try:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), suffix=".part")
            with os.fdopen(fd, "wb") as handle:
                handle.write(data)
            os.replace(tmp, path)
        except OSError as exc:
            logger.warning("thumbnail cache write failed: %s", type(exc).__name__)
            if tmp and os.path.exists(tmp):
                os.remove(tmp)
