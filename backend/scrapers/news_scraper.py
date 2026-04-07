import logging
from datetime import datetime, timezone
from time import mktime
from typing import Optional
from urllib.parse import urljoin

import feedparser
import httpx
from bs4 import BeautifulSoup
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import async_session
from models import NewsArticle

logger = logging.getLogger(__name__)

AI_KEYWORDS = [
    "ai", "llm", "gpt", "model", "language model", "neural", "transformer",
    "machine learning", "deep learning", "generative", "reasoning", "benchmark",
    "training", "inference", "multimodal", "vision", "agent", "safety",
    "alignment", "rlhf", "fine-tun", "token", "context window", "parameter",
    "release", "launch", "introducing", "announcing", "update", "new",
]

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "safety": ["safety", "alignment", "rlhf", "responsible", "bias", "harm", "risk", "policy", "regulation", "ethics", "red team"],
    "research": ["research", "paper", "arxiv", "benchmark", "training", "pretraining", "fine-tun", "evaluation", "study", "dataset"],
    "product": ["release", "launch", "introducing", "announcing", "available", "api", "product", "update", "new model", "version"],
}


def classify_category(title: str, summary: str = "") -> str:
    text = f"{title} {summary}".lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            return category
    return "general"

NEWS_SOURCES = [
    {"company": "OpenAI", "model_family": "GPT", "type": "rss", "url": "https://openai.com/blog/rss.xml"},
    {"company": "Anthropic", "model_family": "Claude", "type": "html", "url": "https://www.anthropic.com/news", "selector": "a[href*='/news/']", "title_selector": "h3"},
    {"company": "Google DeepMind", "model_family": "Gemini", "type": "rss", "url": "https://blog.google/technology/ai/rss/"},
    {"company": "Meta AI", "model_family": "Llama", "type": "html", "url": "https://ai.meta.com/blog/", "selector": "a[href*='/blog/']", "title_selector": "h3, h2, span"},
    {"company": "xAI", "model_family": "Grok", "type": "html", "url": "https://x.ai/blog", "selector": "a[href*='/blog/']", "title_selector": "h2, h3"},
    {"company": "Cohere", "model_family": "Command R", "type": "html", "url": "https://cohere.com/blog", "selector": "a[href*='/blog/']", "title_selector": "h2, h3"},
    {"company": "Mistral AI", "model_family": "Mistral", "type": "html", "url": "https://mistral.ai/news/", "selector": "a[href*='/news/']", "title_selector": "h2, h3"},
    {"company": "Alibaba (Qwen)", "model_family": "Qwen", "type": "html", "url": "https://qwenlm.github.io/blog/", "selector": "a[href*='/blog/']", "title_selector": "h2, h3"},
    {"company": "DeepSeek", "model_family": "DeepSeek", "type": "html", "url": "https://api-docs.deepseek.com/news", "selector": "a", "title_selector": "h2, h3"},
    {"company": "Microsoft", "model_family": "Phi", "type": "rss", "url": "https://www.microsoft.com/en-us/research/feed/"},
    {"company": "Inflection AI", "model_family": "Inflection", "type": "html", "url": "https://inflection.ai/blog", "selector": "a[href*='/blog']", "title_selector": "h2, h3"},
    {"company": "01.AI", "model_family": "Yi", "type": "html", "url": "https://www.01.ai", "selector": "a", "title_selector": "h2, h3"},
    {"company": "NVIDIA", "model_family": "Nemotron", "type": "rss", "url": "https://developer.nvidia.com/blog/feed/"},
    {"company": "TII", "model_family": "Falcon", "type": "html", "url": "https://falconllm.tii.ae", "selector": "a", "title_selector": "h2, h3"},
    {"company": "AI21 Labs", "model_family": "Jamba", "type": "html", "url": "https://www.ai21.com/blog", "selector": "a[href*='/blog/']", "title_selector": "h2, h3"},
]

HEADERS = {"User-Agent": "AI-Dashboard-Bot/1.0 (Educational/Research)"}


def is_ai_related(title: str, summary: str = "") -> bool:
    text = f"{title} {summary}".lower()
    return any(kw in text for kw in AI_KEYWORDS)


def parse_rss_date(entry) -> Optional[datetime]:
    for attr in ("published_parsed", "updated_parsed"):
        parsed = getattr(entry, attr, None)
        if parsed:
            return datetime.fromtimestamp(mktime(parsed), tz=timezone.utc)
    return None


def scrape_rss(source: dict, html: str) -> list[dict]:
    articles = []
    try:
        feed = feedparser.parse(html)
        for entry in feed.entries[:20]:
            title = entry.get("title", "").strip()
            link = entry.get("link", "").strip()
            summary = entry.get("summary", "").strip()
            if not title or not link:
                continue
            if not is_ai_related(title, summary):
                continue
            articles.append({
                "company": source["company"],
                "model_family": source["model_family"],
                "title": title,
                "url": link,
                "summary": summary[:500] if summary else None,
                "category": classify_category(title, summary),
                "published_at": parse_rss_date(entry),
            })
    except Exception as e:
        logger.error(f"RSS parse failed for {source['company']}: {e}")
    return articles


def scrape_html(source: dict, html: str) -> list[dict]:
    articles = []
    try:
        soup = BeautifulSoup(html, "html.parser")
        links = soup.select(source.get("selector", "a"))[:20]
        seen_urls: set[str] = set()

        for link_el in links:
            href = link_el.get("href", "")
            if not href or href in ("#", "/"):
                continue
            if href.startswith("/"):
                href = urljoin(source["url"], href)
            if href in seen_urls:
                continue
            seen_urls.add(href)

            title_el = link_el.select_one(source.get("title_selector", "h2, h3"))
            title = title_el.get_text(strip=True) if title_el else link_el.get_text(strip=True)
            if not title or len(title) < 5:
                continue
            if not is_ai_related(title):
                continue

            articles.append({
                "company": source["company"],
                "model_family": source["model_family"],
                "title": title[:500],
                "url": href,
                "summary": None,
                "category": classify_category(title),
                "published_at": None,
            })
    except Exception as e:
        logger.error(f"HTML parse failed for {source['company']}: {e}")
    return articles


async def scrape_all_news():
    logger.info("Starting news scrape for all sources...")
    all_articles: list[dict] = []

    async with httpx.AsyncClient(headers=HEADERS, timeout=15, follow_redirects=True) as client:
        for source in NEWS_SOURCES:
            try:
                resp = await client.get(source["url"])
                resp.raise_for_status()
                raw = resp.text
            except Exception as e:
                logger.error(f"Fetch failed for {source['company']}: {e}")
                continue

            if source["type"] == "rss":
                articles = scrape_rss(source, raw)
            else:
                articles = scrape_html(source, raw)
            all_articles.extend(articles)
            logger.info(f"  {source['company']}: {len(articles)} articles found")

    if not all_articles:
        return

    async with async_session() as session:
        stmt = sqlite_insert(NewsArticle).values(all_articles).on_conflict_do_nothing(index_elements=["url"])
        result = await session.execute(stmt)
        await session.commit()
        logger.info(f"News scrape complete: {result.rowcount} new articles saved out of {len(all_articles)} found")
