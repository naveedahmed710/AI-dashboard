import json
import os

from fastapi import APIRouter

router = APIRouter(tags=["models-info"])

_MODELS_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "models_config.json")


def _load_models() -> list[dict]:
    try:
        with open(_MODELS_PATH, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []


@router.get("/models-info")
async def get_models_info():
    return _load_models()
