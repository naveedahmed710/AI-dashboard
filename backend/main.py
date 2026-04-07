import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from database import init_db
from routers import news, cloud_status, stocks, visitors, frameworks, trending_repos, benchmarks, pricing, gpu_pricing, models_info
from scheduler import start_scheduler, shutdown_scheduler

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%H:%M:%S",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    start_scheduler()
    yield
    shutdown_scheduler()


app = FastAPI(title="AI Intelligence Dashboard", version="1.0.0", lifespan=lifespan)

app.state.limiter = visitors.limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4006",
        "http://127.0.0.1:4006",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(news.router, prefix="/api")
app.include_router(cloud_status.router, prefix="/api")
app.include_router(stocks.router, prefix="/api")
app.include_router(visitors.router, prefix="/api")
app.include_router(frameworks.router, prefix="/api")
app.include_router(trending_repos.router, prefix="/api")
app.include_router(benchmarks.router, prefix="/api")
app.include_router(pricing.router, prefix="/api")
app.include_router(gpu_pricing.router, prefix="/api")
app.include_router(models_info.router, prefix="/api")


@app.get("/api/health")
async def health_check():
    return {"status": "ok"}
