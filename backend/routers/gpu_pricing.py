from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter
from schemas import GPUPriceOut

router = APIRouter(tags=["gpu-pricing"])

_cached: list[dict] = []
_cached_at: datetime | None = None
_CACHE_TTL_SECONDS = 1800  # 30 minutes


@router.get("/gpu-pricing", response_model=list[GPUPriceOut])
async def get_gpu_pricing():
    global _cached, _cached_at

    now = datetime.now(timezone.utc)
    if _cached_at is None or (now - _cached_at).total_seconds() > _CACHE_TTL_SECONDS:
        from scrapers.gpu_scraper import fetch_gpu_prices
        _cached = await fetch_gpu_prices()
        _cached_at = now

    scraped_at = _cached_at
    return [
        {**entry, "scraped_at": scraped_at}
        for entry in _cached
    ]
