import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.date import DateTrigger
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def run_news_scraper():
    from scrapers.news_scraper import scrape_all_news
    logger.info("[Scheduler] Running news scraper...")
    await scrape_all_news()


async def run_status_poller():
    from scrapers.status_poller import poll_all_statuses
    logger.info("[Scheduler] Running cloud status poller...")
    await poll_all_statuses()


async def run_stock_fetcher():
    from scrapers.stock_fetcher import fetch_all_stocks
    logger.info("[Scheduler] Running stock price fetcher...")
    await fetch_all_stocks()


async def run_data_pruning():
    from scrapers.status_poller import prune_old_statuses
    logger.info("[Scheduler] Running data pruning...")
    await prune_old_statuses()


async def run_framework_scraper():
    from scrapers.framework_scraper import fetch_all_frameworks
    logger.info("[Scheduler] Running framework version scraper...")
    await fetch_all_frameworks()


async def run_github_scraper():
    from scrapers.github_scraper import fetch_trending_repos
    logger.info("[Scheduler] Running GitHub trending repos scraper...")
    await fetch_trending_repos()


async def run_benchmark_scraper():
    from scrapers.benchmark_scraper import fetch_benchmark_scores
    logger.info("[Scheduler] Running benchmark scores loader...")
    await fetch_benchmark_scores()


def start_scheduler():
    scheduler.add_job(
        run_news_scraper,
        trigger=IntervalTrigger(hours=6),
        id="news_scraper",
        name="Scrape AI news from official blogs",
        replace_existing=True,
    )

    scheduler.add_job(
        run_status_poller,
        trigger=IntervalTrigger(minutes=5),
        id="status_poller",
        name="Poll cloud provider status pages",
        replace_existing=True,
    )

    scheduler.add_job(
        run_stock_fetcher,
        trigger=CronTrigger(hour=17, minute=30, timezone="US/Eastern"),
        id="stock_fetcher",
        name="Fetch daily stock prices after market close",
        replace_existing=True,
    )

    scheduler.add_job(
        run_data_pruning,
        trigger=IntervalTrigger(hours=12),
        id="data_pruning",
        name="Prune old cloud status records",
        replace_existing=True,
    )

    scheduler.add_job(
        run_framework_scraper,
        trigger=IntervalTrigger(hours=6),
        id="framework_scraper",
        name="Fetch latest framework versions from GitHub",
        replace_existing=True,
    )

    scheduler.add_job(
        run_github_scraper,
        trigger=IntervalTrigger(hours=6),
        id="github_scraper",
        name="Fetch trending AI repos from GitHub",
        replace_existing=True,
    )

    scheduler.add_job(
        run_benchmark_scraper,
        trigger=IntervalTrigger(hours=24),
        id="benchmark_scraper",
        name="Load/refresh benchmark scores",
        replace_existing=True,
    )

    run_at = datetime.now() + timedelta(seconds=2)
    scheduler.add_job(run_news_scraper, trigger=DateTrigger(run_date=run_at), id="news_startup", replace_existing=True)
    scheduler.add_job(run_status_poller, trigger=DateTrigger(run_date=run_at), id="status_startup", replace_existing=True)
    scheduler.add_job(run_stock_fetcher, trigger=DateTrigger(run_date=run_at), id="stock_startup", replace_existing=True)
    scheduler.add_job(run_framework_scraper, trigger=DateTrigger(run_date=run_at), id="framework_startup", replace_existing=True)
    scheduler.add_job(run_github_scraper, trigger=DateTrigger(run_date=run_at), id="github_startup", replace_existing=True)
    scheduler.add_job(run_benchmark_scraper, trigger=DateTrigger(run_date=run_at), id="benchmark_startup", replace_existing=True)

    scheduler.start()
    logger.info("[Scheduler] Started with news(6h), status(5min), stocks(17:30 ET), pruning(12h), frameworks(6h), github(6h), benchmarks(24h)")


def shutdown_scheduler():
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("[Scheduler] Shut down")
