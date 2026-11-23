"""Stable codes for the refusals of the classification panel and review (#594).

The interface translates these refusals by ``error_code`` rather than by the
English ``detail`` text, so the text may change without breaking it. The
refusal keeps its HTTP status and its ``detail``; the Problem Details handler
turns the structured detail into ``error_code`` + ``detail``
(``_normalize_http_detail``).
"""

from __future__ import annotations

from enum import Enum

from fastapi import HTTPException, status


class ClassificationRefusal(str, Enum):
    DOMAIN_INVALID = "CLASSIFICATION_DOMAIN_INVALID"
    ACTIVITY_INVALID = "CLASSIFICATION_ACTIVITY_INVALID"
    ACTIVITY_DOMAIN_MISMATCH = "CLASSIFICATION_ACTIVITY_DOMAIN_MISMATCH"
    DOMAIN_INACTIVE = "CLASSIFICATION_DOMAIN_INACTIVE"
    TARGET_USER_INVALID = "CLASSIFICATION_TARGET_USER_INVALID"
    TARGET_USER_REQUIRED = "CLASSIFICATION_TARGET_USER_REQUIRED"
    TARGET_ORG_UNIT_INVALID = "CLASSIFICATION_TARGET_ORG_UNIT_INVALID"
    TARGET_ORG_UNIT_REQUIRED = "CLASSIFICATION_TARGET_ORG_UNIT_REQUIRED"
    DOCUMENT_CATEGORY_INVALID = "DOCUMENT_CATEGORY_INVALID"
    REVIEW_NOT_OPEN = "REVIEW_NOT_OPEN"
    REVIEW_DOCUMENT_STATE_INVALID = "REVIEW_DOCUMENT_STATE_INVALID"
    REVIEW_IMPORT_ITEM_STATE_INVALID = "REVIEW_IMPORT_ITEM_STATE_INVALID"
    REVIEW_STAGED_FILE_MISSING = "REVIEW_STAGED_FILE_MISSING"
    PATH_UNBUILDABLE = "CLASSIFICATION_PATH_UNBUILDABLE"
    FILENAME_EMPTY = "FILENAME_EMPTY"


def classification_refusal(
    code: ClassificationRefusal,
    message: str,
    status_code: int = status.HTTP_400_BAD_REQUEST,
) -> HTTPException:
    """The HTTPException to raise for a classification refusal."""
    return HTTPException(
        status_code=status_code, detail={"error": code.value, "message": message}
    )
