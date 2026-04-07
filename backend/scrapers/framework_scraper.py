import logging
from datetime import datetime, timezone

import httpx
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import async_session
from models import FrameworkRelease

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "AI-Dashboard-Bot/1.0 (Educational/Research)",
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
}

FRAMEWORKS = [
    {"name": "pytorch", "display_name": "PyTorch", "repo": "pytorch/pytorch", "category": "Training Framework"},
    {"name": "tensorflow", "display_name": "TensorFlow", "repo": "tensorflow/tensorflow", "category": "Training Framework"},
    {"name": "transformers", "display_name": "Hugging Face Transformers", "repo": "huggingface/transformers", "category": "Model Library"},
    {"name": "langchain", "display_name": "LangChain", "repo": "langchain-ai/langchain", "category": "LLM Framework"},
    {"name": "llama_index", "display_name": "LlamaIndex", "repo": "run-llama/llama_index", "category": "LLM Framework"},
    {"name": "ollama", "display_name": "Ollama", "repo": "ollama/ollama", "category": "Local Inference"},
    {"name": "vllm", "display_name": "vLLM", "repo": "vllm-project/vllm", "category": "Inference Engine"},
    {"name": "triton", "display_name": "OpenAI Triton", "repo": "triton-lang/triton", "category": "Compiler"},
    {"name": "peft", "display_name": "PEFT (Hugging Face)", "repo": "huggingface/peft", "category": "Fine-tuning"},
    {"name": "trl", "display_name": "TRL (Hugging Face)", "repo": "huggingface/trl", "category": "Fine-tuning"},
    {"name": "diffusers", "display_name": "Diffusers (Hugging Face)", "repo": "huggingface/diffusers", "category": "Generative AI"},
    {"name": "autogen", "display_name": "AutoGen (Microsoft)", "repo": "microsoft/autogen", "category": "AI Agents"},
    {"name": "crewai", "display_name": "CrewAI", "repo": "crewAIInc/crewAI", "category": "AI Agents"},
    {"name": "instructor", "display_name": "Instructor", "repo": "instructor-ai/instructor", "category": "LLM Framework"},
    {"name": "litellm", "display_name": "LiteLLM", "repo": "BerriAI/litellm", "category": "LLM Framework"},
]


def parse_github_date(date_str: str | None) -> datetime | None:
    if not date_str:
        return None
    try:
        return datetime.fromisoformat(date_str.replace("Z", "+00:00"))
    except Exception:
        return None


async def fetch_all_frameworks():
    logger.info("Starting framework release fetch...")
    records: list[dict] = []

    async with httpx.AsyncClient(headers=HEADERS, timeout=15, follow_redirects=True) as client:
        for fw in FRAMEWORKS:
            try:
                resp = await client.get(f"https://api.github.com/repos/{fw['repo']}/releases/latest")
                if resp.status_code == 404:
                    resp = await client.get(f"https://api.github.com/repos/{fw['repo']}/tags")
                    if resp.status_code == 200:
                        tags = resp.json()
                        version = tags[0]["name"] if tags else "unknown"
                        records.append({
                            "name": fw["name"],
                            "display_name": fw["display_name"],
                            "version": version,
                            "release_date": None,
                            "release_url": f"https://github.com/{fw['repo']}/releases",
                            "description": None,
                            "category": fw["category"],
                        })
                    continue
                if resp.status_code != 200:
                    logger.warning(f"GitHub API returned {resp.status_code} for {fw['name']}")
                    continue
                data = resp.json()
                version = data.get("tag_name", "unknown")
                body = data.get("body", "") or ""
                description = body[:300].strip() if body else None
                records.append({
                    "name": fw["name"],
                    "display_name": fw["display_name"],
                    "version": version,
                    "release_date": parse_github_date(data.get("published_at")),
                    "release_url": data.get("html_url", f"https://github.com/{fw['repo']}/releases"),
                    "description": description,
                    "category": fw["category"],
                })
                logger.info(f"  {fw['display_name']}: {version}")
            except Exception as e:
                logger.error(f"Failed to fetch release for {fw['name']}: {e}")

    if not records:
        logger.warning("No framework releases fetched")
        return

    now = datetime.now(timezone.utc)
    async with async_session() as session:
        for record in records:
            stmt = (
                sqlite_insert(FrameworkRelease)
                .values(**record)
                .on_conflict_do_update(
                    index_elements=["name"],
                    set_={
                        "version": record["version"],
                        "release_date": record["release_date"],
                        "release_url": record["release_url"],
                        "description": record["description"],
                        "scraped_at": now,
                    },
                )
            )
            await session.execute(stmt)
        await session.commit()
    logger.info(f"Framework fetch complete: {len(records)} frameworks updated")
