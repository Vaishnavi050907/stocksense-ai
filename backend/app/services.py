from __future__ import annotations

import math
import re
import statistics
from typing import Any
from urllib.parse import urlparse

from .agents import run_analysis_agents
from .data import COMPANY_BY_SYMBOL, LEARNING_TOPICS, OFFICIAL_SOURCES
from .market_data import DemoMarketDataProvider, normalize_symbol


def search_companies(query: str) -> list[dict[str, Any]]:
    return DemoMarketDataProvider().search_companies(query)


def _returns(values: tuple[float, ...]) -> list[float]:
    return [current / previous - 1 for previous, current in zip(values, values[1:]) if previous > 0]


def research_report(symbol: str) -> dict[str, Any] | None:
    company = COMPANY_BY_SYMBOL.get(normalize_symbol(symbol))
    if company is None:
        return None
    return {
        "symbol": company.symbol,
        "company_name": company.name,
        "sector": company.sector,
        "data_status": "synthetic_demo_only",
        "as_of": None,
        "summary": "Live exchange data, verified fundamentals and sourced news are not configured. Findings below clearly separate unavailable information from synthetic calculations.",
        "fundamentals": None,
        "agents": run_analysis_agents(company),
        "sources": OFFICIAL_SOURCES,
        "disclaimer": "For education only. This is not investment advice, and the synthetic demo series is not historical market data.",
    }


def verify_claims(text: str, source_url: str | None = None) -> dict[str, Any]:
    cleaned = text.strip()
    statements = [part.strip() for part in re.split(r"(?<=[.!?])\s+|\n+", cleaned) if part.strip()]
    valid_url = None
    if source_url:
        parsed = urlparse(source_url)
        if parsed.scheme != "https" or not parsed.hostname:
            raise ValueError("Source URL must use HTTPS and include a hostname.")
        valid_url = source_url
    # External pages are intentionally not fetched in demo mode (prevents SSRF and false citations).
    return {
        "classification": "insufficient_evidence",
        "claims": statements[:20],
        "supporting_evidence": [],
        "contradicting_evidence": [],
        "submitted_url": valid_url,
        "source_retrieval": "disabled_demo_mode",
        "explanation": "No source content was retrieved or checked. Insufficient evidence does not mean a claim is false. Compare it with an original exchange filing or regulator release.",
        "sources": OFFICIAL_SOURCES,
    }


def forecast(symbol: str, horizon: int) -> dict[str, Any] | None:
    company = COMPANY_BY_SYMBOL.get(normalize_symbol(symbol))
    if company is None:
        return None
    if not 1 <= horizon <= 60:
        raise ValueError("Horizon must be between 1 and 60 sample periods.")
    returns = _returns(company.demo_series)
    daily_mean = statistics.mean(returns) if returns else 0
    daily_volatility = statistics.stdev(returns) if len(returns) > 1 else 0
    horizon_mean = daily_mean * horizon
    horizon_sigma = daily_volatility * math.sqrt(horizon)
    return {
        "symbol": company.symbol,
        "horizon_sample_periods": horizon,
        "method": "Historical scenario arithmetic on synthetic normalized demo series",
        "data_status": "synthetic_demo_only",
        "observations": len(company.demo_series),
        "scenarios": [
            {"name": "Optimistic illustration", "change_pct": (horizon_mean + horizon_sigma) * 100},
            {"name": "Neutral illustration", "change_pct": horizon_mean * 100},
            {"name": "Pessimistic illustration", "change_pct": (horizon_mean - horizon_sigma) * 100},
        ],
        "uncertainty_pct": horizon_sigma * 100,
        "limitations": [
            "The input series is synthetic and is not actual stock history.",
            "This is a scenario illustration, not a forecast of a future price or return.",
            "A short synthetic series cannot represent real market volatility or structural changes.",
        ],
    }


def simulate_portfolio(assets: list[dict[str, Any]]) -> dict[str, Any]:
    if not assets or len(assets) > 20:
        raise ValueError("Provide between 1 and 20 hypothetical portfolio assets.")
    normalized: list[tuple[Any, float]] = []
    seen: set[str] = set()
    for asset in assets:
        symbol = normalize_symbol(asset["symbol"])
        amount = float(asset["amount"])
        if symbol not in COMPANY_BY_SYMBOL:
            raise ValueError(f"Unknown demo symbol: {symbol}.")
        if symbol in seen:
            raise ValueError(f"Duplicate symbol: {symbol}.")
        if not math.isfinite(amount) or amount <= 0 or amount > 1_000_000_000:
            raise ValueError("Each hypothetical amount must be positive and no more than ₹1,000,000,000.")
        seen.add(symbol)
        normalized.append((COMPANY_BY_SYMBOL[symbol], amount))

    total = sum(amount for _, amount in normalized)
    allocations = [
        {
            "symbol": company.symbol,
            "company_name": company.name,
            "sector": company.sector,
            "hypothetical_amount": amount,
            "allocation_pct": amount / total * 100,
        }
        for company, amount in normalized
    ]
    scenarios = [
        {"market_move_pct": shock, "illustrative_portfolio_change": total * shock / 100}
        for shock in (-5, -10, -20)
    ]
    return {
        "total_hypothetical_amount": total,
        "allocations": allocations,
        "sector_allocation_status": "illustrative_sector_tags",
        "scenarios": scenarios,
        "risk_summary": "These arithmetic shocks assume every holding moves by the same selected market percentage. They are not a model of portfolio behavior.",
        "disclaimer": "Hypothetical learning exercise only. No brokerage or real-money activity. Historical or scenario analysis does not predict future results.",
    }


def education_topics() -> list[dict[str, str]]:
    return LEARNING_TOPICS

