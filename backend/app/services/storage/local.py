import os
import hashlib
import shutil
from fastapi import UploadFile
from typing import Tuple, Optional

from app.core.config import settings
from app.core.errors.domain import FileTooLargeError
from app.services.storage.base import IStorageService, unique_storage_name

CHUNK_SIZE = 1 * 1024 * 1024  # 1 Mo — bon compromis perf/RAM pour une V1


class LocalStorageService(IStorageService):
    def __init__(self):
        self.base_path = settings.STORAGE_PATH
        os.makedirs(self.base_path, exist_ok=True)

    async def save_file(self, file: UploadFile, directory: str = "") -> str:
        """Save file without returning checksum (backward compat). Delegates to save_file_with_checksum."""
        path, _ = await self.save_file_with_checksum(file, directory)
        return path

    async def save_file_with_checksum(
        self, file: UploadFile, directory: str = "", max_bytes: int | None = None
    ) -> Tuple[str, str]:
        """
        Save file to local storage while computing SHA-256 in a single streaming pass.
        Never loads the full file into RAM — reads and writes by CHUNK_SIZE-sized chunks.

        ``max_bytes`` (default: settings.MAX_UPLOAD_SIZE) is enforced while
        streaming: the write stops at the first chunk that crosses the cap, the
        partial file is removed and FileTooLargeError is raised. The file is
        written to ``<name>.part`` and renamed at the end so a crash or a
        rejection never leaves a half-written file under its final name.

        Returns (relative_path, checksum_sha256_hex).
        The SHA-256 is the canonical fingerprint for binary duplicate detection.
        """
        if max_bytes is None:
            max_bytes = settings.MAX_UPLOAD_SIZE
        target_dir = os.path.join(self.base_path, directory)
        os.makedirs(target_dir, exist_ok=True)

        filename = file.filename
        stored_name = unique_storage_name(filename)
        file_path = os.path.join(target_dir, stored_name)

        part_path = file_path + ".part"

        await file.seek(0)

        sha256 = hashlib.sha256()
        received = 0
        try:
            with open(part_path, "wb") as buffer:
                while True:
                    chunk = await file.read(CHUNK_SIZE)
                    if not chunk:
                        break
                    received += len(chunk)
                    if received > max_bytes:
                        raise FileTooLargeError(
                            filename, max_bytes=max_bytes, received_at_least=received
                        )
                    sha256.update(chunk)
                    buffer.write(chunk)
            os.replace(part_path, file_path)
        except BaseException:
            if os.path.exists(part_path):
                os.remove(part_path)
            raise

        relative_path = os.path.join(directory, stored_name).replace("\\", "/")
        return relative_path, sha256.hexdigest()

    def get_full_path(self, relative_path: str) -> str:
        return os.path.join(self.base_path, relative_path)

    def delete_file(self, relative_path: str) -> bool:
        full_path = self.get_full_path(relative_path)
        if os.path.exists(full_path):
            os.remove(full_path)
            return True
        return False

    def rename_file(self, old_relative_path: str, new_filename: str) -> Optional[str]:
        full_path = self.get_full_path(old_relative_path)
        if os.path.exists(full_path):
            directory = os.path.dirname(full_path)
            new_full_path = os.path.join(directory, new_filename)
            os.rename(full_path, new_full_path)

            import posixpath

            dir_relative = posixpath.dirname(old_relative_path)
            if dir_relative == old_relative_path:
                return new_filename
            return posixpath.join(dir_relative, new_filename)
        return None

    def copy_file(self, source_relative_path: str, target_relative_path: str) -> bool:
        source_full_path = self.get_full_path(source_relative_path)
        target_full_path = self.get_full_path(target_relative_path)
        if not os.path.exists(source_full_path):
            return False
        os.makedirs(os.path.dirname(target_full_path), exist_ok=True)
        shutil.copy2(source_full_path, target_full_path)
        return True

    def get_file_content(self, relative_path: str) -> bytes:
        full_path = self.get_full_path(relative_path)
        if os.path.exists(full_path):
            with open(full_path, "rb") as f:
                return f.read()
        return b""

    def write_bytes(self, relative_path: str, content: bytes) -> bool:
        full_path = self.get_full_path(relative_path)
        part_path = full_path + ".part"
        try:
            os.makedirs(os.path.dirname(full_path), exist_ok=True)
            with open(part_path, "wb") as buffer:
                buffer.write(content)
            os.replace(part_path, full_path)
            return True
        except OSError:
            if os.path.exists(part_path):
                os.remove(part_path)
            return False
