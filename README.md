# AI Intelligence Dashboard

A full-stack dashboard that aggregates AI release news from official company blogs, monitors cloud provider statuses, and tracks daily stock prices. **For educational purposes only.**

## Architecture

- **Backend**: Python / FastAPI with SQLAlchemy (SQLite) and APScheduler
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + Recharts

## Features

### AI Release News
Tracks official blog posts and announcements from the top 15 LLM companies:
OpenAI, Anthropic, Google DeepMind, Meta AI, xAI, Cohere, Mistral AI, Alibaba (Qwen), DeepSeek, Microsoft, Inflection AI, 01.AI, NVIDIA, TII, AI21 Labs.

Sources are scraped via RSS feeds and HTML parsing — **no third-party news outlets**.

### Cloud Provider Status
Monitors real-time status of 15 major cloud providers:
AWS, Azure, Google Cloud, Alibaba Cloud, Oracle Cloud, IBM Cloud, Salesforce, SAP, DigitalOcean, Cloudflare, Vercel, Hetzner, Linode, OVHcloud, Huawei Cloud.

Displays a full-width provider grid with color-coded status indicators. Any outages in the last 24 hours are tracked and displayed in a dedicated summary section with timestamps and severity levels.

### Stock Price Tracker
Tracks daily OHLCV prices for publicly traded AI/cloud companies:
MSFT, GOOGL, AMZN, META, NVDA, ORCL, IBM, CRM, BABA, SAP, NET, DOCN, AKAM, OVH.PA.

Features sortable tables, sparkline mini-charts, and expandable 30-day line charts.

### Visitor Tracking
Records page visits and displays the monthly visitor count in the footer. Data is persisted in the database.

## Ports (local development)

| Service | Port | URL |
|--------|------|-----|
| Frontend (Vite) | **4006** | http://localhost:4006 |
| Backend (FastAPI API) | **4007** | http://localhost:4007 |

The Vite dev server proxies `/api/*` to the backend on 4007.

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 4007
```

The backend runs on `http://localhost:4007`. On startup it will:
1. Create the SQLite database (`dashboard.db`)
2. Run an initial scrape of all data sources
3. Schedule recurring scrapes (news: 6h, status: 5min, stocks: daily at 17:30 ET)

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:4006` and proxies `/api` requests to the backend on port **4007**.

## API Endpoints

| Endpoint | Description |
|---|---|
| `GET /api/news?company=&limit=50&offset=0` | AI release news articles |
| `GET /api/news/companies` | List of tracked companies |
| `GET /api/cloud-status` | Latest status + 24h outage history per provider |
| `GET /api/stocks?ticker=&days=30` | Stock price history |
| `GET /api/stocks/latest` | Latest price per ticker |
| `GET /api/stocks/tickers` | List of tracked tickers |
| `POST /api/visitors/record` | Record a visit and return stats |
| `GET /api/visitors/stats` | Get visitor count stats |
| `GET /api/health` | Health check |

## Data Refresh Schedule

| Data | Frequency |
|---|---|
| AI News | Every 6 hours |
| Cloud Status | Every 5 minutes |
| Stock Prices | Daily at 17:30 ET (after market close) |

All scrapers also run once on backend startup.

## Disclaimer

This dashboard is for **educational purposes only**. All data is sourced from official company websites and public APIs.
