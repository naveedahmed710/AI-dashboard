from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import FrameworkRelease
from schemas import FrameworkReleaseOut

router = APIRouter(tags=["frameworks"])


@router.get("/frameworks", response_model=list[FrameworkReleaseOut])
async def get_frameworks(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(FrameworkRelease).order_by(FrameworkRelease.category, FrameworkRelease.display_name)
    )
    return result.scalars().all()
