from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import NewsArticle
from schemas import NewsArticleOut

router = APIRouter(tags=["news"])


@router.get("/news", response_model=list[NewsArticleOut])
async def get_news(
    company: Optional[str] = Query(None, description="Filter by company name"),
    category: Optional[str] = Query(None, description="Filter by category: research, product, safety, general"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    query = select(NewsArticle).order_by(NewsArticle.published_at.desc().nullslast(), NewsArticle.scraped_at.desc())

    if company:
        query = query.where(NewsArticle.company.ilike(f"%{company}%"))
    if category:
        query = query.where(NewsArticle.category == category)

    query = query.offset(offset).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/news/companies", response_model=list[str])
async def get_news_companies(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(NewsArticle.company).distinct().order_by(NewsArticle.company)
    )
    return result.scalars().all()


@router.get("/news/categories", response_model=list[str])
async def get_news_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(NewsArticle.category).distinct().order_by(NewsArticle.category)
    )
    return [r for r in result.scalars().all() if r]
