from pydantic import BaseModel, ConfigDict
from datetime import datetime, date
from typing import Optional, Any


class NewsArticleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company: str
    model_family: Optional[str] = None
    title: str
    url: str
    summary: Optional[str] = None
    category: Optional[str] = None
    published_at: Optional[datetime] = None
    scraped_at: Optional[datetime] = None


class CloudStatusOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    provider: str
    category: Optional[str] = "cloud_infra"
    status_url: Optional[str] = None
    indicator: str
    description: Optional[str] = None
    components: Optional[str] = None
    checked_at: Optional[datetime] = None


class OutageEvent(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    provider: str
    indicator: str
    description: Optional[str] = None
    checked_at: Optional[datetime] = None


class CloudStatusWithOutages(BaseModel):
    current: CloudStatusOut
    outages_24h: list[OutageEvent] = []


class StockPriceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticker: str
    company_name: Optional[str] = None
    date: date
    open: Optional[float] = None
    close: Optional[float] = None
    high: Optional[float] = None
    low: Optional[float] = None
    volume: Optional[int] = None
    change_pct: Optional[float] = None


class VisitorStats(BaseModel):
    monthly_count: int
    total_count: int


class FrameworkReleaseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    display_name: Optional[str] = None
    version: Optional[str] = None
    release_date: Optional[datetime] = None
    release_url: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    scraped_at: Optional[datetime] = None


class TrendingRepoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner: str
    name: str
    full_name: str
    description: Optional[str] = None
    stars: Optional[int] = None
    forks: Optional[int] = None
    language: Optional[str] = None
    url: Optional[str] = None
    topics: Optional[str] = None
    scraped_at: Optional[datetime] = None


class BenchmarkScoreOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    model_name: str
    provider: Optional[str] = None
    benchmark: str
    score: Optional[float] = None
    rank: Optional[int] = None
    scraped_at: Optional[datetime] = None


class PricingEntry(BaseModel):
    provider: str
    model: str
    context_window: str
    input_per_million: Optional[float] = None
    output_per_million: Optional[float] = None
    modalities: str
    api_available: bool
    notes: Optional[str] = None


class GPUPriceOut(BaseModel):
    provider: str
    gpu_model: str
    vram_gb: Optional[int] = None
    price_per_hour: Optional[float] = None
    availability: str
    region: Optional[str] = None
    scraped_at: Optional[datetime] = None
