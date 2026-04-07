from typing import Optional
from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import StockPrice
from schemas import StockPriceOut

router = APIRouter(tags=["stocks"])

MAX_STOCK_ROWS = 2000


@router.get("/stocks", response_model=list[StockPriceOut])
async def get_stocks(
    ticker: Optional[str] = Query(None, description="Filter by ticker symbol"),
    days: int = Query(30, ge=1, le=365, description="Number of days of history"),
    db: AsyncSession = Depends(get_db),
):
    cutoff = date.today() - timedelta(days=days)
    query = (
        select(StockPrice)
        .where(StockPrice.date >= cutoff)
        .order_by(StockPrice.ticker, StockPrice.date.desc())
        .limit(MAX_STOCK_ROWS)
    )
    if ticker:
        query = query.where(StockPrice.ticker == ticker.upper())

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/stocks/tickers", response_model=list[dict])
async def get_tickers(db: AsyncSession = Depends(get_db)):
    query = (
        select(StockPrice.ticker, StockPrice.company_name)
        .distinct(StockPrice.ticker)
        .order_by(StockPrice.ticker)
    )
    result = await db.execute(query)
    rows = result.all()
    return [{"ticker": r[0], "company_name": r[1]} for r in rows]


@router.get("/stocks/latest", response_model=list[StockPriceOut])
async def get_latest_stocks(db: AsyncSession = Depends(get_db)):
    subq = (
        select(
            StockPrice.ticker,
            func.max(StockPrice.date).label("latest_date"),
        )
        .group_by(StockPrice.ticker)
        .subquery()
    )
    query = (
        select(StockPrice)
        .join(
            subq,
            (StockPrice.ticker == subq.c.ticker)
            & (StockPrice.date == subq.c.latest_date),
        )
        .order_by(StockPrice.ticker)
    )
    result = await db.execute(query)
    return result.scalars().all()
