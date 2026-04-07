from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import BenchmarkScore
from schemas import BenchmarkScoreOut

router = APIRouter(tags=["benchmarks"])


@router.get("/benchmarks", response_model=list[BenchmarkScoreOut])
async def get_benchmarks(
    benchmark: Optional[str] = Query(None, description="Filter by benchmark name"),
    db: AsyncSession = Depends(get_db),
):
    query = select(BenchmarkScore).order_by(BenchmarkScore.benchmark, BenchmarkScore.rank)
    if benchmark:
        query = query.where(BenchmarkScore.benchmark == benchmark)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/benchmarks/names", response_model=list[str])
async def get_benchmark_names(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(BenchmarkScore.benchmark).distinct().order_by(BenchmarkScore.benchmark)
    )
    return result.scalars().all()
