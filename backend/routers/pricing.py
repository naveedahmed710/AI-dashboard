import json
import os

from fastapi import APIRouter
from schemas import PricingEntry

router = APIRouter(tags=["pricing"])

_PRICING_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "pricing.json")


def _load_pricing() -> list[dict]:
    try:
        with open(_PRICING_PATH, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []


@router.get("/pricing", response_model=list[PricingEntry])
async def get_pricing():
    return _load_pricing()
