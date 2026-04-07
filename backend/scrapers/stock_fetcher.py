import logging

import yfinance as yf
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import async_session
from models import StockPrice

logger = logging.getLogger(__name__)

TICKERS = {
    "MSFT": "Microsoft",
    "GOOGL": "Alphabet (Google)",
    "AMZN": "Amazon",
    "META": "Meta Platforms",
    "NVDA": "NVIDIA",
    "ORCL": "Oracle",
    "IBM": "IBM",
    "CRM": "Salesforce",
    "BABA": "Alibaba",
    "SAP": "SAP",
    "NET": "Cloudflare",
    "DOCN": "DigitalOcean",
    "AKAM": "Akamai (Linode)",
    "OVH.PA": "OVHcloud",
}


def fetch_stock_data(ticker: str, company_name: str, period: str = "1mo") -> list[dict]:
    rows = []
    try:
        stock = yf.Ticker(ticker)
        hist = stock.history(period=period)
        if hist.empty:
            logger.warning(f"No data returned for {ticker}")
            return rows

        prev_close = None
        for date_idx, row in hist.iterrows():
            close_price = row.get("Close")
            open_price = row.get("Open")
            high_price = row.get("High")
            low_price = row.get("Low")
            volume = row.get("Volume")

            change_pct = None
            if prev_close and prev_close != 0 and close_price:
                change_pct = round(((close_price - prev_close) / prev_close) * 100, 4)
            prev_close = close_price

            trade_date = date_idx.date() if hasattr(date_idx, "date") else date_idx
            rows.append({
                "ticker": ticker,
                "company_name": company_name,
                "date": trade_date,
                "open": round(float(open_price), 4) if open_price else None,
                "close": round(float(close_price), 4) if close_price else None,
                "high": round(float(high_price), 4) if high_price else None,
                "low": round(float(low_price), 4) if low_price else None,
                "volume": int(volume) if volume else None,
                "change_pct": change_pct,
            })
    except Exception as e:
        logger.error(f"Stock fetch failed for {ticker}: {e}")
    return rows


async def fetch_all_stocks():
    logger.info("Starting stock price fetch for all tickers...")
    all_rows: list[dict] = []

    for ticker, company_name in TICKERS.items():
        rows = fetch_stock_data(ticker, company_name)
        all_rows.extend(rows)
        logger.info(f"  {ticker} ({company_name}): {len(rows)} days of data")

    if not all_rows:
        return

    async with async_session() as session:
        stmt = sqlite_insert(StockPrice).values(all_rows).on_conflict_do_nothing()
        result = await session.execute(stmt)
        await session.commit()
        logger.info(f"Stock fetch complete: {result.rowcount} new records saved out of {len(all_rows)} fetched")
