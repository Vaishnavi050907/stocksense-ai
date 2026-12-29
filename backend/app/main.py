from __future__ import annotations

import os
import time
from collections import deque
from contextlib import asynccontextmanager
from typing import Any
from urllib.parse import urlparse

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import select

from .auth import get_current_user, router as auth_router
from .data import COMPANIES, OFFICIAL_SOURCES
from .database import SessionLocal, create_tables
from .market_data import MarketDataProvider, create_market_data_provider
from .models import CompanyInfo, EvidenceSource, User
from .services import education_topics, forecast, research_report, simulate_portfolio, verify_claims

load_dotenv()


@asynccontextmanager
async def lifespan(_: FastAPI):
    create_tables()
    with SessionLocal() as session:
        for company in COMPANIES:
            session.merge(CompanyInfo(symbol=company.symbol, name=company.name, sector=company.sector))
        existing_source_urls = set(session.scalars(select(EvidenceSource.url)).all())
        for source in OFFICIAL_SOURCES:
            if source["url"] not in existing_source_urls:
                session.add(EvidenceSource(url=source["url"], organization=source["organization"], source_type=source["kind"]))
        session.commit()
    yield


app = FastAPI(
    title="StockSense AI API",
    description="Evidence-aware, demo-first research and hypothetical risk analysis.",
    version="0.1.0",
    lifespan=lifespan,
)

def configured_cors_origins() -> list[str]:
    environment = os.getenv("APP_ENV", "development").casefold()
    configured = os.getenv("CORS_ORIGINS", "")
    if environment == "production" and not configured.strip():
        raise RuntimeError("Set CORS_ORIGINS to the exact HTTPS frontend origin before production startup.")

    origins = [origin.strip() for origin in configured.split(",") if origin.strip()]
    if environment == "production":
        for origin in origins:
            parsed = urlparse(origin)
            if (
                parsed.scheme != "https"
                or not parsed.netloc
                or "*" in parsed.netloc
                or parsed.path
                or parsed.query
                or parsed.fragment
            ):
                raise ValueError("Production CORS_ORIGINS entries must be exact HTTPS origins without paths.")
        if not origins:
            raise RuntimeError("At least one HTTPS frontend origin is required in production.")
        return origins
    return origins or ["http://localhost:3000", "http://127.0.0.1:3000"]


origins = configured_cors_origins()
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(auth_router)
market_data_provider: MarketDataProvider = create_market_data_provider(os.getenv("MARKET_DATA_PROVIDER", "demo"))

_request_times: dict[str, deque[float]] = {}
_rate_limit = 60
_rate_window_seconds = 60
_auth_request_times: dict[tuple[str, str], deque[float]] = {}
_auth_rate_limits = {
    "/api/auth/login": (8, 15 * 60),
    "/api/auth/signup": (6, 60 * 60),
    "/api/auth/google": (8, 15 * 60),
    "/api/auth/password/forgot": (5, 15 * 60),
    "/api/auth/password/reset": (8, 15 * 60),
}


@app.middleware("http")
async def limit_api_requests(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        address = request.client.host if request.client else "unknown"
        now = time.monotonic()
        if request.method in {"POST", "PATCH", "PUT", "DELETE"} and request.url.path.startswith("/api/auth/"):
            origin = request.headers.get("origin")
            if origin and origin not in origins:
                return JSONResponse(status_code=403, content={"detail": "Request origin is not allowed."})

        auth_limit = _auth_rate_limits.get(request.url.path)
        if auth_limit:
            limit, window_seconds = auth_limit
            auth_key = (address, request.url.path)
            auth_recent = _auth_request_times.setdefault(auth_key, deque())
            while auth_recent and now - auth_recent[0] > window_seconds:
                auth_recent.popleft()
            if len(auth_recent) >= limit:
                return JSONResponse(status_code=429, content={"detail": "Too many attempts. Please wait before trying again."})
            auth_recent.append(now)

        recent = _request_times.setdefault(address, deque())
        while recent and now - recent[0] > _rate_window_seconds:
            recent.popleft()
        if len(recent) >= _rate_limit:
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded. Wait a minute and try again."})
        recent.append(now)
        if len(_request_times) > 1024:
            for stale_address in list(_request_times)[:256]:
                if not _request_times[stale_address] or now - _request_times[stale_address][-1] > _rate_window_seconds:
                    del _request_times[stale_address]
        if len(_auth_request_times) > 4096:
            for stale_key in list(_auth_request_times)[:1024]:
                _, path = stale_key
                window_seconds = _auth_rate_limits[path][1]
                queue = _auth_request_times[stale_key]
                if not queue or now - queue[-1] > window_seconds:
                    del _auth_request_times[stale_key]

    return await call_next(request)


class VerificationRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    source_url: str | None = Field(default=None, max_length=2000)


class PortfolioAssetInput(BaseModel):
    symbol: str = Field(min_length=1, max_length=24)
    amount: float = Field(gt=0, le=1_000_000_000, allow_inf_nan=False)


class PortfolioRequest(BaseModel):
    assets: list[PortfolioAssetInput] = Field(min_length=1, max_length=20)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "mode": "demo", "market_data": "synthetic_demo_only"}


@app.get("/api/market/overview")
def market_overview(_: User = Depends(get_current_user)) -> dict[str, Any]:
    return market_data_provider.get_indices()


@app.get("/api/market/indices")
def market_indices(_: User = Depends(get_current_user)) -> dict[str, Any]:
    return market_data_provider.get_indices()


@app.get("/api/stocks/search")
def stock_search(
    q: str = Query(default="", max_length=80),
    limit: int = Query(default=10, ge=1, le=25),
    _: User = Depends(get_current_user),
) -> dict[str, Any]:
    return {
        "results": market_data_provider.search_companies(q, limit),
        "data_status": "sample_reference_directory",
        "message": "Names, symbols, sectors, and exchange labels are for demonstration and are not exchange-verified.",
    }


@app.get("/api/stocks/{symbol}")
def stock_details(symbol: str, _: User = Depends(get_current_user)) -> dict[str, Any]:
    stock = market_data_provider.get_stock(symbol)
    if stock is None:
        raise HTTPException(status_code=404, detail="Symbol is not in the sample company directory.")
    return stock


@app.get("/api/stocks/{symbol}/history")
def stock_history(
    symbol: str,
    days: int = Query(default=30, ge=5, le=365),
    _: User = Depends(get_current_user),
) -> dict[str, Any]:
    history = market_data_provider.get_stock_history(symbol, days)
    if history is None:
        raise HTTPException(status_code=404, detail="Symbol is not in the sample company directory.")
    return history


@app.get("/api/stocks/{symbol}/research")
def stock_research(symbol: str, _: User = Depends(get_current_user)) -> dict[str, Any]:
    report = research_report(symbol)
    if report is None:
        raise HTTPException(status_code=404, detail="Symbol is not in the demo company directory.")
    return report


@app.get("/api/ai-research/{symbol}")
def ai_research(symbol: str, _: User = Depends(get_current_user)) -> dict[str, Any]:
    report = research_report(symbol)
    if report is None:
        raise HTTPException(status_code=404, detail="Symbol is not in the demo company directory.")
    return {
        "mode": "deterministic_demo_agents",
        "llm_configured": False,
        "llm_note": "No LLM adapter is implemented; demonstration agents are deterministic.",
        "agents": report["agents"],
        "verification_policy": "Claims without retrieved supporting passages are not presented as verified.",
    }


@app.post("/api/news-verification/check")
def news_verification(request: VerificationRequest, _: User = Depends(get_current_user)) -> dict[str, Any]:
    try:
        return verify_claims(request.text, request.source_url)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.get("/api/evidence/sources")
def evidence_sources(_: User = Depends(get_current_user)) -> dict[str, Any]:
    return {
        "sources": OFFICIAL_SOURCES,
        "retrieval_enabled": False,
        "message": "These are official source links, not evidence for a specific claim. No source documents are currently ingested.",
    }


@app.get("/api/forecast/{symbol}")
def market_forecast(
    symbol: str,
    horizon: int = Query(default=10, ge=1, le=60),
    _: User = Depends(get_current_user),
) -> dict[str, Any]:
    result = forecast(symbol, horizon)
    if result is None:
        raise HTTPException(status_code=404, detail="Symbol is not in the demo company directory.")
    return result


@app.post("/api/portfolio/simulate")
def portfolio_simulation(request: PortfolioRequest, _: User = Depends(get_current_user)) -> dict[str, Any]:
    try:
        return simulate_portfolio([asset.model_dump() for asset in request.assets])
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.get("/api/learning/topics")
def learning_centre(_: User = Depends(get_current_user)) -> dict[str, Any]:
    return {"topics": education_topics(), "languages": ["en", "hi"]}
