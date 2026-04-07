import logging
from datetime import datetime, timezone

import httpx

logger = logging.getLogger(__name__)

HEADERS = {
    "User-Agent": "AI-Dashboard-Bot/1.0 (Educational/Research)",
    "Accept": "application/json",
}

# Static fallback GPU pricing data (manually maintained baseline)
STATIC_GPU_PRICES = [
    {"provider": "Lambda Labs", "gpu_model": "H100 SXM5 80GB", "vram_gb": 80, "price_per_hour": 2.49, "availability": "available", "region": "us-west-2"},
    {"provider": "Lambda Labs", "gpu_model": "A100 SXM4 80GB", "vram_gb": 80, "price_per_hour": 1.29, "availability": "available", "region": "us-west-2"},
    {"provider": "Lambda Labs", "gpu_model": "A10 24GB", "vram_gb": 24, "price_per_hour": 0.60, "availability": "available", "region": "us-east-1"},
    {"provider": "Lambda Labs", "gpu_model": "RTX 6000 Ada 48GB", "vram_gb": 48, "price_per_hour": 0.80, "availability": "available", "region": "us-west-2"},
    {"provider": "RunPod", "gpu_model": "H100 SXM5 80GB", "vram_gb": 80, "price_per_hour": 2.69, "availability": "available", "region": "US"},
    {"provider": "RunPod", "gpu_model": "A100 SXM4 80GB", "vram_gb": 80, "price_per_hour": 1.64, "availability": "available", "region": "US"},
    {"provider": "RunPod", "gpu_model": "RTX 4090 24GB", "vram_gb": 24, "price_per_hour": 0.44, "availability": "available", "region": "US"},
    {"provider": "RunPod", "gpu_model": "RTX 3090 24GB", "vram_gb": 24, "price_per_hour": 0.22, "availability": "available", "region": "EU"},
    {"provider": "AWS (On-Demand)", "gpu_model": "H100 80GB (p5.48xlarge/8)", "vram_gb": 80, "price_per_hour": 98.32, "availability": "available", "region": "us-east-1"},
    {"provider": "AWS (On-Demand)", "gpu_model": "A100 80GB (p4de.24xlarge/8)", "vram_gb": 80, "price_per_hour": 40.97, "availability": "available", "region": "us-east-1"},
    {"provider": "Google Cloud", "gpu_model": "H100 80GB (a3-highgpu-8g/8)", "vram_gb": 80, "price_per_hour": 32.77, "availability": "available", "region": "us-central1"},
    {"provider": "Google Cloud", "gpu_model": "A100 80GB (a2-ultragpu-8g/8)", "vram_gb": 80, "price_per_hour": 40.04, "availability": "available", "region": "us-central1"},
    {"provider": "Microsoft Azure", "gpu_model": "H100 80GB (ND H100 v5/8)", "vram_gb": 80, "price_per_hour": 32.77, "availability": "available", "region": "eastus"},
    {"provider": "Microsoft Azure", "gpu_model": "A100 80GB (ND A100 v4/8)", "vram_gb": 80, "price_per_hour": 32.77, "availability": "available", "region": "eastus"},
    {"provider": "CoreWeave", "gpu_model": "H100 SXM5 80GB", "vram_gb": 80, "price_per_hour": 2.06, "availability": "available", "region": "US"},
    {"provider": "CoreWeave", "gpu_model": "A100 SXM4 80GB", "vram_gb": 80, "price_per_hour": 2.21, "availability": "available", "region": "US"},
]


async def fetch_gpu_prices() -> list[dict]:
    """Fetch live GPU pricing from Lambda Labs API, fall back to static data."""
    results = list(STATIC_GPU_PRICES)
    live_fetched = False

    try:
        async with httpx.AsyncClient(headers=HEADERS, timeout=10) as client:
            resp = await client.get("https://cloud.lambdalabs.com/api/v1/instance-types")
            if resp.status_code == 200:
                data = resp.json().get("data", {})
                lambda_prices = []
                for instance_name, info in data.items():
                    specs = info.get("instance_type", {})
                    regions = info.get("regions_with_capacity_available", [])
                    price = specs.get("price_cents_per_hour")
                    gpu_desc = specs.get("gpu_description", instance_name)
                    vram = None
                    # Try to extract VRAM from description
                    import re
                    match = re.search(r"(\d+)\s*GB", gpu_desc, re.IGNORECASE)
                    if match:
                        vram = int(match.group(1))
                    lambda_prices.append({
                        "provider": "Lambda Labs",
                        "gpu_model": gpu_desc,
                        "vram_gb": vram,
                        "price_per_hour": round(price / 100, 4) if price else None,
                        "availability": "available" if regions else "unavailable",
                        "region": regions[0]["name"] if regions else "unknown",
                    })
                # Replace Lambda Labs static entries with live data
                results = [r for r in results if r["provider"] != "Lambda Labs"]
                results = lambda_prices + results
                live_fetched = True
                logger.info(f"Lambda Labs live pricing fetched: {len(lambda_prices)} instance types")
    except Exception as e:
        logger.warning(f"Lambda Labs API fetch failed, using static data: {e}")

    if not live_fetched:
        logger.info("Using static GPU pricing data")

    return results
