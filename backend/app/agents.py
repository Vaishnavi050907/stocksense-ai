from __future__ import annotations

import math
import statistics
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable

from .data import Company

Agent = Callable[[Company], dict[str, Any]]


def fundamental_analysis_agent(company: Company) -> dict[str, Any]:
    return {
        "agent": "Fundamental analysis",
        "status": "unavailable",
        "findings": ["No verified company financial statements are connected; revenue, earnings and ratios are not available."],
        "evidence": [],
        "uncertainty": "No fundamental conclusion can be supported from the demo dataset.",
    }


def technical_analysis_agent(company: Company) -> dict[str, Any]:
    values = company.demo_series
    returns = [current / previous - 1 for previous, current in zip(values, values[1:]) if previous > 0]
    volatility = statistics.stdev(returns) * math.sqrt(252) if len(returns) > 1 else None
    moving_average = statistics.mean(values[-5:])
    return {
        "agent": "Technical analysis",
        "status": "synthetic_demo",
        "findings": [
            f"Synthetic sample 5-period average: {moving_average:.2f} normalized units.",
            f"Synthetic annualized sample volatility: {volatility:.1%}." if volatility is not None else "Not enough synthetic observations to estimate volatility.",
        ],
        "evidence": [],
        "uncertainty": "These calculations use a generated normalized demo series, not historical exchange prices.",
    }


def financial_news_agent(company: Company) -> dict[str, Any]:
    return {
        "agent": "Financial news",
        "status": "unavailable",
        "findings": ["No news provider or live article feed is configured."],
        "evidence": [],
        "uncertainty": "No current headlines or company announcements were retrieved.",
    }


def economic_analysis_agent(company: Company) -> dict[str, Any]:
    return {
        "agent": "Economic analysis",
        "status": "unavailable",
        "findings": ["No RBI or economic data feed is configured."],
        "evidence": [],
        "uncertainty": "No current policy or macroeconomic impact has been assessed.",
    }


def risk_analysis_agent(company: Company) -> dict[str, Any]:
    return {
        "agent": "Risk analysis",
        "status": "limited",
        "findings": ["A company-specific risk assessment needs verified financial, market and disclosure data."],
        "evidence": [],
        "uncertainty": "Do not interpret the synthetic price series as a risk estimate for this company.",
    }


def verification_agent(company: Company) -> dict[str, Any]:
    return {
        "agent": "Verification",
        "status": "no_claims_verified",
        "findings": ["No company-specific factual claim was verified against a retrieved primary source."],
        "evidence": [],
        "uncertainty": "Official source links are directories only; they do not prove any statement in this report.",
    }


AGENTS: tuple[Agent, ...] = (
    fundamental_analysis_agent,
    technical_analysis_agent,
    financial_news_agent,
    economic_analysis_agent,
    risk_analysis_agent,
    verification_agent,
)


def run_analysis_agents(company: Company) -> list[dict[str, Any]]:
    with ThreadPoolExecutor(max_workers=len(AGENTS)) as executor:
        return list(executor.map(lambda agent: agent(company), AGENTS))
