"""Validation helpers for citizen and field photograph uploads."""
import os
import uuid

from fastapi import HTTPException, UploadFile

MAX_PHOTO_BYTES = 15 * 1024 * 1024
PHOTO_SIGNATURES = {
    ".jpg": ("image/jpeg", (b"\xff\xd8\xff",)),
    ".jpeg": ("image/jpeg", (b"\xff\xd8\xff",)),
    ".png": ("image/png", (b"\x89PNG\r\n\x1a\n",)),
    ".webp": ("image/webp", (b"RIFF",)),
}


async def save_photo(upload: UploadFile, directory: str, prefix: str) -> tuple[str, str]:
    """Validate a bounded image upload and save it under a server-generated name."""
    extension = os.path.splitext(upload.filename or "")[1].lower()
    expected = PHOTO_SIGNATURES.get(extension)
    if not expected:
        raise HTTPException(415, "Upload a JPG, PNG, or WebP image")

    contents = await upload.read(MAX_PHOTO_BYTES + 1)
    if len(contents) > MAX_PHOTO_BYTES:
        raise HTTPException(413, "Image must be smaller than 15 MB")
    media_type, signatures = expected
    valid = contents.startswith(signatures)
    if extension == ".webp":
        valid = valid and contents[8:12] == b"WEBP"
    if not valid:
        raise HTTPException(415, "The file contents do not match the selected image format")

    os.makedirs(directory, exist_ok=True)
    path = os.path.join(directory, f"{prefix}_{uuid.uuid4().hex}{extension}")
    with open(path, "wb") as destination:
        destination.write(contents)
    return path, media_type
