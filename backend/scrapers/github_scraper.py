import json
import logging
from datetime import datetime, timezone

import httpx
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import async_session
from models import TrendingRepo

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "AI-Dashboard-Bot/1.0 (Educational/Research)",
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
}

SEARCH_QUERIES = [
    {"q": "topic:large-language-models", "label": "LLM"},
    {"q": "topic:llm", "label": "LLM"},
    {"q": "topic:machine-learning language:python", "label": "ML"},
    {"q": "topic:generative-ai", "label": "Generative AI"},
    {"q": "topic:ai-agents", "label": "AI Agents"},
    {"q": "topic:rag", "label": "RAG"},
]


async def fetch_trending_repos():
    logger.info("Starting GitHub trending AI repos fetch...")
    seen: set[str] = set()
    all_repos: list[dict] = []

    async with httpx.AsyncClient(headers=HEADERS, timeout=20, follow_redirects=True) as client:
        for query in SEARCH_QUERIES:
            try:
                params = {
                    "q": query["q"],
                    "sort": "stars",
                    "order": "desc",
                    "per_page": 10,
                }
                resp = await client.get("https://api.github.com/search/repositories", params=params)
                if resp.status_code == 403:
                    logger.warning("GitHub API rate limit hit, stopping early")
                    break
                resp.raise_for_status()
                data = resp.json()
                items = data.get("items", [])
                for item in items:
                    full_name = item.get("full_name", "")
                    if full_name in seen:
                        continue
                    seen.add(full_name)
                    topics = item.get("topics", [])
                    all_repos.append({
                        "owner": item.get("owner", {}).get("login", ""),
                        "name": item.get("name", ""),
                        "full_name": full_name,
                        "description": (item.get("description") or "")[:500],
                        "stars": item.get("stargazers_count", 0),
                        "forks": item.get("forks_count", 0),
                        "language": item.get("language"),
                        "url": item.get("html_url", ""),
                        "topics": json.dumps(topics[:10]),
                    })
                logger.info(f"  Query '{query['q']}': {len(items)} repos found")
            except Exception as e:
                logger.error(f"GitHub search failed for query '{query['q']}': {e}")

    if not all_repos:
        logger.warning("No trending repos fetched")
        return

    # Keep top 50 by stars
    all_repos.sort(key=lambda r: r.get("stars") or 0, reverse=True)
    top_repos = all_repos[:50]

    now = datetime.now(timezone.utc)
    async with async_session() as session:
        # Clear old and insert fresh
        from sqlalchemy import delete
        from models import TrendingRepo as TR
        await session.execute(delete(TR))
        for repo in top_repos:
            session.add(TrendingRepo(
                owner=repo["owner"],
                name=repo["name"],
                full_name=repo["full_name"],
                description=repo["description"],
                stars=repo["stars"],
                forks=repo["forks"],
                language=repo["language"],
                url=repo["url"],
                topics=repo["topics"],
                scraped_at=now,
            ))
        await session.commit()
    logger.info(f"GitHub trending fetch complete: {len(top_repos)} repos saved")
