from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select, func, extract
from sqlalchemy.ext.asyncio import AsyncSession
from slowapi import Limiter
from slowapi.util import get_remote_address

from database import get_db
from models import SiteVisitor
from schemas import VisitorStats

router = APIRouter(tags=["visitors"])
limiter = Limiter(key_func=get_remote_address)


@router.post("/visitors/record", response_model=VisitorStats)
@limiter.limit("6/minute")
async def record_visit(request: Request, db: AsyncSession = Depends(get_db)):
    visitor = SiteVisitor(visited_at=datetime.now(timezone.utc))
    db.add(visitor)
    await db.commit()
    return await _get_stats(db)


@router.get("/visitors/stats", response_model=VisitorStats)
async def get_visitor_stats(db: AsyncSession = Depends(get_db)):
    return await _get_stats(db)


async def _get_stats(db: AsyncSession) -> VisitorStats:
    now = datetime.now(timezone.utc)

    monthly_q = select(func.count(SiteVisitor.id)).where(
        extract("year", SiteVisitor.visited_at) == now.year,
        extract("month", SiteVisitor.visited_at) == now.month,
    )
    monthly_result = await db.execute(monthly_q)
    monthly_count = monthly_result.scalar() or 0

    total_q = select(func.count(SiteVisitor.id))
    total_result = await db.execute(total_q)
    total_count = total_result.scalar() or 0

    return VisitorStats(monthly_count=monthly_count, total_count=total_count)
