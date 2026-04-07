from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import TrendingRepo
from schemas import TrendingRepoOut

router = APIRouter(tags=["trending-repos"])


@router.get("/trending-repos", response_model=list[TrendingRepoOut])
async def get_trending_repos(
    limit: int = Query(30, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(TrendingRepo).order_by(TrendingRepo.stars.desc()).limit(limit)
    )
    return result.scalars().all()
