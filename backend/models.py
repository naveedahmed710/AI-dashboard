from sqlalchemy import Column, Integer, String, Float, BigInteger, DateTime, Text, UniqueConstraint, Date, Boolean
from sqlalchemy.sql import func


def _get_base():
    from database import Base
    return Base


Base = _get_base()


class NewsArticle(Base):
    __tablename__ = "news_articles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    company = Column(String(100), nullable=False, index=True)
    model_family = Column(String(100))
    title = Column(String(500), nullable=False)
    url = Column(String(1000), nullable=False, unique=True)
    summary = Column(Text)
    category = Column(String(50), index=True)
    published_at = Column(DateTime)
    scraped_at = Column(DateTime, server_default=func.now())


class CloudStatus(Base):
    __tablename__ = "cloud_statuses"

    id = Column(Integer, primary_key=True, autoincrement=True)
    provider = Column(String(100), nullable=False, index=True)
    category = Column(String(50), index=True, server_default="cloud_infra")
    status_url = Column(String(500))
    indicator = Column(String(50), nullable=False)
    description = Column(Text)
    components = Column(Text)
    checked_at = Column(DateTime, server_default=func.now())


class StockPrice(Base):
    __tablename__ = "stock_prices"

    id = Column(Integer, primary_key=True, autoincrement=True)
    ticker = Column(String(20), nullable=False, index=True)
    company_name = Column(String(200))
    date = Column(Date, nullable=False)
    open = Column(Float)
    close = Column(Float)
    high = Column(Float)
    low = Column(Float)
    volume = Column(BigInteger)
    change_pct = Column(Float)

    __table_args__ = (
        UniqueConstraint("ticker", "date", name="uq_ticker_date"),
    )


class SiteVisitor(Base):
    __tablename__ = "site_visitors"

    id = Column(Integer, primary_key=True, autoincrement=True)
    visited_at = Column(DateTime, server_default=func.now(), index=True)


class FrameworkRelease(Base):
    __tablename__ = "framework_releases"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    display_name = Column(String(200))
    version = Column(String(100))
    release_date = Column(DateTime)
    release_url = Column(String(1000))
    description = Column(Text)
    category = Column(String(100))
    scraped_at = Column(DateTime, server_default=func.now())


class TrendingRepo(Base):
    __tablename__ = "trending_repos"

    id = Column(Integer, primary_key=True, autoincrement=True)
    owner = Column(String(200), nullable=False)
    name = Column(String(200), nullable=False)
    full_name = Column(String(400), nullable=False, unique=True)
    description = Column(Text)
    stars = Column(Integer)
    forks = Column(Integer)
    language = Column(String(100))
    url = Column(String(1000))
    topics = Column(Text)
    scraped_at = Column(DateTime, server_default=func.now())


class BenchmarkScore(Base):
    __tablename__ = "benchmark_scores"

    id = Column(Integer, primary_key=True, autoincrement=True)
    model_name = Column(String(300), nullable=False)
    provider = Column(String(200))
    benchmark = Column(String(100), nullable=False, index=True)
    score = Column(Float)
    rank = Column(Integer)
    scraped_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        UniqueConstraint("model_name", "benchmark", name="uq_model_benchmark"),
    )
