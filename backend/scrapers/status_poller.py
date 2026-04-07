import json
import logging
from datetime import datetime, timezone, timedelta

import httpx
from sqlalchemy import delete

from database import async_session
from models import CloudStatus

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "AI-Dashboard-Bot/1.0 (Educational/Research)",
    "Accept": "application/json",
}

CLOUD_PROVIDERS = [
    {"provider": "AWS", "category": "cloud_infra", "type": "custom", "url": "https://health.aws.amazon.com/health/status", "status_url": "https://health.aws.amazon.com"},
    {"provider": "Microsoft Azure", "category": "cloud_infra", "type": "custom", "url": "https://status.azure.com/en-us/status", "status_url": "https://status.azure.com"},
    {"provider": "Google Cloud", "category": "cloud_infra", "type": "custom", "url": "https://status.cloud.google.com", "status_url": "https://status.cloud.google.com"},
    {"provider": "Alibaba Cloud", "category": "cloud_infra", "type": "custom", "url": "https://status.alibabacloud.com", "status_url": "https://status.alibabacloud.com"},
    {"provider": "Oracle Cloud", "category": "cloud_infra", "type": "statuspage_api", "url": "https://ocloudinfra.statuspage.io/api/v2/summary.json", "status_url": "https://ocistatus.oraclecloud.com"},
    {"provider": "IBM Cloud", "category": "cloud_infra", "type": "custom", "url": "https://cloud.ibm.com/status", "status_url": "https://cloud.ibm.com/status"},
    {"provider": "Salesforce", "category": "cloud_infra", "type": "custom", "url": "https://status.salesforce.com", "status_url": "https://status.salesforce.com"},
    {"provider": "SAP", "category": "cloud_infra", "type": "custom", "url": "https://www.sap.com/about/trust-center/cloud-service-status.html", "status_url": "https://www.sap.com/about/trust-center/cloud-service-status.html"},
    {"provider": "DigitalOcean", "category": "cloud_infra", "type": "statuspage_api", "url": "https://status.digitalocean.com/api/v2/summary.json", "status_url": "https://status.digitalocean.com"},
    {"provider": "Cloudflare", "category": "cloud_infra", "type": "statuspage_api", "url": "https://www.cloudflarestatus.com/api/v2/summary.json", "status_url": "https://www.cloudflarestatus.com"},
    {"provider": "Vercel", "category": "cloud_infra", "type": "statuspage_api", "url": "https://www.vercel-status.com/api/v2/summary.json", "status_url": "https://www.vercel-status.com"},
    {"provider": "Hetzner", "category": "cloud_infra", "type": "custom", "url": "https://status.hetzner.com/en", "status_url": "https://status.hetzner.com"},
    {"provider": "Linode (Akamai)", "category": "cloud_infra", "type": "statuspage_api", "url": "https://status.linode.com/api/v2/summary.json", "status_url": "https://status.linode.com"},
    {"provider": "OVHcloud", "category": "cloud_infra", "type": "custom", "url": "https://status.ovhcloud.com", "status_url": "https://status.ovhcloud.com"},
    # LLM API providers
    {"provider": "OpenAI", "category": "llm_api", "type": "statuspage_api", "url": "https://status.openai.com/api/v2/summary.json", "status_url": "https://status.openai.com"},
    {"provider": "Anthropic", "category": "llm_api", "type": "statuspage_api", "url": "https://status.anthropic.com/api/v2/summary.json", "status_url": "https://status.anthropic.com"},
    {"provider": "Groq", "category": "llm_api", "type": "statuspage_api", "url": "https://groqstatus.com/api/v2/summary.json", "status_url": "https://groqstatus.com"},
    {"provider": "Together AI", "category": "llm_api", "type": "statuspage_api", "url": "https://status.together.ai/api/v2/summary.json", "status_url": "https://status.together.ai"},
    {"provider": "Replicate", "category": "llm_api", "type": "statuspage_api", "url": "https://replicatestatus.com/api/v2/summary.json", "status_url": "https://replicatestatus.com"},
    {"provider": "Mistral AI", "category": "llm_api", "type": "statuspage_api", "url": "https://mistralstatus.com/api/v2/summary.json", "status_url": "https://mistralstatus.com"},
    {"provider": "Cohere", "category": "llm_api", "type": "custom", "url": "https://status.cohere.com", "status_url": "https://status.cohere.com"},
    {"provider": "Hugging Face", "category": "llm_api", "type": "statuspage_api", "url": "https://status.huggingface.co/api/v2/summary.json", "status_url": "https://status.huggingface.co"},
]


async def poll_statuspage_api(client: httpx.AsyncClient, provider_config: dict) -> dict:
    try:
        resp = await client.get(provider_config["url"])
        resp.raise_for_status()
        data = resp.json()

        indicator = data.get("status", {}).get("indicator", "unknown")
        description = data.get("status", {}).get("description", "")
        components = [
            {"name": c.get("name", "Unknown"), "status": c.get("status", "unknown")}
            for c in data.get("components", [])[:15]
        ]

        return {
            "provider": provider_config["provider"],
            "category": provider_config.get("category", "cloud_infra"),
            "status_url": provider_config["status_url"],
            "indicator": indicator,
            "description": description,
            "components": json.dumps(components),
        }
    except Exception as e:
        logger.error(f"Statuspage API poll failed for {provider_config['provider']}: {e}")
        return {
            "provider": provider_config["provider"],
            "category": provider_config.get("category", "cloud_infra"),
            "status_url": provider_config["status_url"],
            "indicator": "unknown",
            "description": f"Failed to fetch status: {str(e)[:200]}",
            "components": "[]",
        }


async def poll_custom_status(client: httpx.AsyncClient, provider_config: dict) -> dict:
    try:
        resp = await client.get(provider_config["status_url"])
        if resp.status_code == 200:
            indicator = "none"
            description = "All Systems Operational"
        else:
            indicator = "minor"
            description = f"HTTP {resp.status_code} from status page"
    except Exception as e:
        indicator = "unknown"
        description = f"Could not reach status page: {str(e)[:200]}"

    return {
        "provider": provider_config["provider"],
        "category": provider_config.get("category", "cloud_infra"),
        "status_url": provider_config["status_url"],
        "indicator": indicator,
        "description": description,
        "components": "[]",
    }


async def poll_all_statuses():
    logger.info("Starting cloud status poll for all providers...")
    results = []

    async with httpx.AsyncClient(headers=HEADERS, timeout=10, follow_redirects=True) as client:
        for provider_config in CLOUD_PROVIDERS:
            if provider_config["type"] == "statuspage_api":
                result = await poll_statuspage_api(client, provider_config)
            else:
                result = await poll_custom_status(client, provider_config)
            results.append(result)
            logger.info(f"  {result['provider']}: {result['indicator']}")

    now = datetime.now(timezone.utc)
    async with async_session() as session:
        for result in results:
            session.add(CloudStatus(
                provider=result["provider"],
                category=result.get("category", "cloud_infra"),
                status_url=result["status_url"],
                indicator=result["indicator"],
                description=result["description"],
                components=result["components"],
                checked_at=now,
            ))
        await session.commit()
        logger.info(f"Cloud status poll complete: {len(results)} providers checked")


async def prune_old_statuses(keep_hours: int = 48):
    cutoff = datetime.now(timezone.utc) - timedelta(hours=keep_hours)
    async with async_session() as session:
        result = await session.execute(
            delete(CloudStatus).where(CloudStatus.checked_at < cutoff)
        )
        await session.commit()
        if result.rowcount:
            logger.info(f"Pruned {result.rowcount} old cloud status records")
