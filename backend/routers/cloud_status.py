from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import CloudStatus
from schemas import CloudStatusOut, CloudStatusWithOutages, OutageEvent

router = APIRouter(tags=["cloud-status"])

NON_OUTAGE_INDICATORS = {"none", "operational"}


@router.get("/cloud-status", response_model=list[CloudStatusWithOutages])
async def get_cloud_status(
    category: Optional[str] = Query(None, description="Filter by category: cloud_infra or llm_api"),
    db: AsyncSession = Depends(get_db),
):
    """Return the most recent status for each provider plus any outages in the last 24h."""

    # Latest status per provider
    subq_base = select(
        CloudStatus.provider,
        func.max(CloudStatus.checked_at).label("latest"),
    ).group_by(CloudStatus.provider)

    if category:
        subq_base = subq_base.where(CloudStatus.category == category)

    subq = subq_base.subquery()

    latest_query = (
        select(CloudStatus)
        .join(
            subq,
            (CloudStatus.provider == subq.c.provider)
            & (CloudStatus.checked_at == subq.c.latest),
        )
        .order_by(CloudStatus.provider)
    )

    if category:
        latest_query = latest_query.where(CloudStatus.category == category)

    latest_result = await db.execute(latest_query)
    latest_statuses = latest_result.scalars().all()

    # Outage records from the last 24 hours (anything not "none"/"operational")
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    outage_query = (
        select(CloudStatus)
        .where(
            and_(
                CloudStatus.checked_at >= cutoff,
                CloudStatus.indicator.notin_(NON_OUTAGE_INDICATORS),
            )
        )
        .order_by(CloudStatus.provider, CloudStatus.checked_at.desc())
    )

    outage_result = await db.execute(outage_query)
    outage_rows = outage_result.scalars().all()

    outage_map: dict[str, list[OutageEvent]] = {}
    for row in outage_rows:
        outage_map.setdefault(row.provider, []).append(
            OutageEvent(
                provider=row.provider,
                indicator=row.indicator,
                description=row.description,
                checked_at=row.checked_at,
            )
        )

    results = []
    for status in latest_statuses:
        results.append(
            CloudStatusWithOutages(
                current=CloudStatusOut.model_validate(status),
                outages_24h=outage_map.get(status.provider, []),
            )
        )

    return results
