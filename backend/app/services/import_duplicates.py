"""Tenant-wide duplicate check shared by import analysis and import commit.

A file is already known to the tenant when its checksum matches a live
document, or a file that still waits for a reviewer (open classification
review on another import item: no document exists yet, REC-07).
"""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.classification_reasons import (
    DUPLICATE_IN_TENANT_MESSAGE,
    DUPLICATE_PENDING_REVIEW_MESSAGE,
)
from app.models.classification_review import ClassificationReview
from app.models.document import Document
from app.models.document_version import DocumentVersion
from app.models.import_job import ImportJob
from app.models.import_job_item import ImportJobItem


async def tenant_duplicate_reason(
    db: AsyncSession,
    *,
    checksum: str | None,
    tenant_id: UUID,
    exclude_item_id: UUID | None = None,
) -> str | None:
    """Return why this checksum is a duplicate in the tenant, or None."""
    if not checksum:
        return None
    document = await db.execute(
        select(DocumentVersion.id)
        .join(Document, Document.id == DocumentVersion.document_id)
        .where(
            DocumentVersion.checksum_sha256 == checksum,
            Document.tenant_id == tenant_id,
            Document.deleted_at.is_(None),
        )
        .limit(1)
    )
    if document.scalar_one_or_none() is not None:
        return DUPLICATE_IN_TENANT_MESSAGE

    pending = (
        select(ClassificationReview.id)
        .join(
            ImportJobItem, ImportJobItem.id == ClassificationReview.import_job_item_id
        )
        .join(ImportJob, ImportJob.id == ImportJobItem.import_job_id)
        .where(
            ImportJobItem.checksum_sha256 == checksum,
            ImportJob.tenant_id == tenant_id,
            ClassificationReview.review_status == "open",
        )
        .limit(1)
    )
    if exclude_item_id is not None:
        pending = pending.where(ImportJobItem.id != exclude_item_id)
    if (await db.execute(pending)).scalar_one_or_none() is not None:
        return DUPLICATE_PENDING_REVIEW_MESSAGE
    return None
