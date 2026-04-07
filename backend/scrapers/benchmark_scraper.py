import logging
from datetime import datetime, timezone

import httpx
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import async_session
from models import BenchmarkScore

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "AI-Dashboard-Bot/1.0 (Educational/Research)",
    "Accept": "application/json",
}

# Hardcoded benchmark data from public leaderboards (updated periodically)
# Sources: LMSYS Chatbot Arena, Open LLM Leaderboard, public benchmarks
BENCHMARK_DATA = [
    # MMLU (5-shot) scores — from public Open LLM Leaderboard / official papers
    {"model_name": "GPT-4o", "provider": "OpenAI", "benchmark": "MMLU", "score": 88.7, "rank": 1},
    {"model_name": "Claude 3.5 Sonnet", "provider": "Anthropic", "benchmark": "MMLU", "score": 88.3, "rank": 2},
    {"model_name": "Gemini 1.5 Pro", "provider": "Google", "benchmark": "MMLU", "score": 85.9, "rank": 3},
    {"model_name": "GPT-4 Turbo", "provider": "OpenAI", "benchmark": "MMLU", "score": 86.5, "rank": 4},
    {"model_name": "Llama 3.1 405B", "provider": "Meta", "benchmark": "MMLU", "score": 85.2, "rank": 5},
    {"model_name": "Mistral Large 2", "provider": "Mistral AI", "benchmark": "MMLU", "score": 84.0, "rank": 6},
    {"model_name": "Command R+", "provider": "Cohere", "benchmark": "MMLU", "score": 75.7, "rank": 7},
    {"model_name": "Llama 3.1 70B", "provider": "Meta", "benchmark": "MMLU", "score": 83.6, "rank": 8},
    {"model_name": "Qwen2 72B", "provider": "Alibaba", "benchmark": "MMLU", "score": 84.2, "rank": 9},
    {"model_name": "DeepSeek-V2", "provider": "DeepSeek", "benchmark": "MMLU", "score": 78.5, "rank": 10},
    {"model_name": "Gemma 2 27B", "provider": "Google", "benchmark": "MMLU", "score": 75.2, "rank": 11},
    {"model_name": "Phi-3 Medium", "provider": "Microsoft", "benchmark": "MMLU", "score": 78.0, "rank": 12},
    # HumanEval (pass@1) — coding benchmark
    {"model_name": "GPT-4o", "provider": "OpenAI", "benchmark": "HumanEval", "score": 90.2, "rank": 1},
    {"model_name": "Claude 3.5 Sonnet", "provider": "Anthropic", "benchmark": "HumanEval", "score": 92.0, "rank": 2},
    {"model_name": "Gemini 1.5 Pro", "provider": "Google", "benchmark": "HumanEval", "score": 84.1, "rank": 3},
    {"model_name": "GPT-4 Turbo", "provider": "OpenAI", "benchmark": "HumanEval", "score": 87.1, "rank": 4},
    {"model_name": "Llama 3.1 405B", "provider": "Meta", "benchmark": "HumanEval", "score": 89.0, "rank": 5},
    {"model_name": "DeepSeek Coder V2", "provider": "DeepSeek", "benchmark": "HumanEval", "score": 90.2, "rank": 6},
    {"model_name": "Mistral Large 2", "provider": "Mistral AI", "benchmark": "HumanEval", "score": 92.0, "rank": 7},
    {"model_name": "Qwen2.5-Coder 32B", "provider": "Alibaba", "benchmark": "HumanEval", "score": 92.7, "rank": 8},
    {"model_name": "Llama 3.1 70B", "provider": "Meta", "benchmark": "HumanEval", "score": 80.5, "rank": 9},
    {"model_name": "Phi-3 Medium", "provider": "Microsoft", "benchmark": "HumanEval", "score": 75.0, "rank": 10},
    # MT-Bench (multi-turn conversation, scale 1-10)
    {"model_name": "GPT-4o", "provider": "OpenAI", "benchmark": "MT-Bench", "score": 9.0, "rank": 1},
    {"model_name": "Claude 3.5 Sonnet", "provider": "Anthropic", "benchmark": "MT-Bench", "score": 9.0, "rank": 2},
    {"model_name": "GPT-4 Turbo", "provider": "OpenAI", "benchmark": "MT-Bench", "score": 9.32, "rank": 3},
    {"model_name": "Gemini 1.5 Pro", "provider": "Google", "benchmark": "MT-Bench", "score": 8.9, "rank": 4},
    {"model_name": "Llama 3.1 405B", "provider": "Meta", "benchmark": "MT-Bench", "score": 8.73, "rank": 5},
    {"model_name": "Mistral Large 2", "provider": "Mistral AI", "benchmark": "MT-Bench", "score": 8.60, "rank": 6},
    {"model_name": "Llama 3.1 70B", "provider": "Meta", "benchmark": "MT-Bench", "score": 8.22, "rank": 7},
    {"model_name": "Qwen2 72B", "provider": "Alibaba", "benchmark": "MT-Bench", "score": 8.41, "rank": 8},
    {"model_name": "DeepSeek-V2", "provider": "DeepSeek", "benchmark": "MT-Bench", "score": 8.97, "rank": 9},
    {"model_name": "Gemma 2 27B", "provider": "Google", "benchmark": "MT-Bench", "score": 7.96, "rank": 10},
    # MATH benchmark (mathematical reasoning)
    {"model_name": "GPT-4o", "provider": "OpenAI", "benchmark": "MATH", "score": 76.6, "rank": 1},
    {"model_name": "Claude 3.5 Sonnet", "provider": "Anthropic", "benchmark": "MATH", "score": 71.1, "rank": 2},
    {"model_name": "Gemini 1.5 Pro", "provider": "Google", "benchmark": "MATH", "score": 67.7, "rank": 3},
    {"model_name": "Llama 3.1 405B", "provider": "Meta", "benchmark": "MATH", "score": 73.8, "rank": 4},
    {"model_name": "DeepSeek-V2", "provider": "DeepSeek", "benchmark": "MATH", "score": 69.2, "rank": 5},
    {"model_name": "Qwen2 72B", "provider": "Alibaba", "benchmark": "MATH", "score": 69.0, "rank": 6},
    {"model_name": "Mistral Large 2", "provider": "Mistral AI", "benchmark": "MATH", "score": 56.7, "rank": 7},
    {"model_name": "Phi-3 Medium", "provider": "Microsoft", "benchmark": "MATH", "score": 53.3, "rank": 8},
    {"model_name": "Llama 3.1 70B", "provider": "Meta", "benchmark": "MATH", "score": 68.0, "rank": 9},
    {"model_name": "Gemma 2 27B", "provider": "Google", "benchmark": "MATH", "score": 42.3, "rank": 10},
]


async def fetch_benchmark_scores():
    logger.info("Loading benchmark scores...")
    now = datetime.now(timezone.utc)

    async with async_session() as session:
        for entry in BENCHMARK_DATA:
            stmt = (
                sqlite_insert(BenchmarkScore)
                .values(
                    model_name=entry["model_name"],
                    provider=entry["provider"],
                    benchmark=entry["benchmark"],
                    score=entry["score"],
                    rank=entry["rank"],
                    scraped_at=now,
                )
                .on_conflict_do_update(
                    index_elements=["model_name", "benchmark"],
                    set_={
                        "score": entry["score"],
                        "rank": entry["rank"],
                        "provider": entry["provider"],
                        "scraped_at": now,
                    },
                )
            )
            await session.execute(stmt)
        await session.commit()
    logger.info(f"Benchmark scores loaded: {len(BENCHMARK_DATA)} entries")
