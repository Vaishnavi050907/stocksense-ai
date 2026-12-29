from datetime import datetime, timedelta, timezone

import pytest

from app.market_data import (
    DemoMarketDataProvider,
    _market_session_status,
    create_market_data_provider,
    normalize_symbol,
)
from app.services import education_topics, forecast, research_report, search_companies, simulate_portfolio, verify_claims


def test_search_is_case_insensitive_and_bounded():
    assert search_companies("reliance")[0]["symbol"] == "RELIANCE"
    assert search_companies("NSE:ICICIBANK")[0]["symbol"] == "ICICIBANK"
    assert search_companies("pharma")[0]["symbol"] == "SUNPHARMA"
    assert search_companies("   ") == []


def test_learning_topics_have_unique_react_keys():
    terms = [topic["term"] for topic in education_topics()]
    assert len(terms) == len(set(terms))


def test_demo_provider_is_deterministic_and_factory_rejects_unconfigured_providers():
    provider = DemoMarketDataProvider()
    first_indices = provider.get_indices()["indices"]
    second_indices = provider.get_indices()["indices"]
    assert [(item["symbol"], item["last"]) for item in first_indices] == [
        (item["symbol"], item["last"]) for item in second_indices
    ]
    first_stock = provider.get_stock("RELIANCE")
    alternate_symbol = provider.get_stock("RELIANCE.NS")
    assert first_stock is not None and alternate_symbol is not None
    assert first_stock["quote"] == alternate_symbol["quote"]
    assert normalize_symbol("BSE:RELIANCE.BO") == "RELIANCE"
    assert isinstance(create_market_data_provider(), DemoMarketDataProvider)
    with pytest.raises(ValueError, match="Unsupported market-data provider"):
        create_market_data_provider("unlicensed")


def test_demo_market_session_clock_handles_open_closed_and_weekends():
    ist = timezone(timedelta(hours=5, minutes=30))
    assert _market_session_status(datetime(2026, 12, 28, 10, 0, tzinfo=ist)) == "Open"
    assert _market_session_status(datetime(2026, 12, 28, 15, 30, tzinfo=ist)) == "Closed"
    assert _market_session_status(datetime(2026, 12, 26, 10, 0, tzinfo=ist)) == "Closed"


def test_report_distinguishes_synthetic_and_unavailable_data():
    report = research_report("INFY")
    assert report is not None
    assert report["data_status"] == "synthetic_demo_only"
    assert report["fundamentals"] is None
    assert all(not agent["evidence"] for agent in report["agents"])


def test_verification_does_not_call_unverified_claims_false():
    result = verify_claims("A company will double next month.")
    assert result["classification"] == "insufficient_evidence"
    assert result["supporting_evidence"] == []
    assert result["source_retrieval"] == "disabled_demo_mode"


def test_verification_rejects_non_https_source_without_fetching():
    with pytest.raises(ValueError):
        verify_claims("Check this claim.", "http://127.0.0.1/private")


def test_forecast_uses_limited_synthetic_scenarios():
    result = forecast("TCS", 10)
    assert result is not None
    assert result["data_status"] == "synthetic_demo_only"
    assert len(result["scenarios"]) == 3
    assert result["observations"] < 100


def test_portfolio_simulation_validates_and_calculates_allocations():
    result = simulate_portfolio([
        {"symbol": "TCS", "amount": 60_000},
        {"symbol": "INFY", "amount": 40_000},
    ])
    assert result["total_hypothetical_amount"] == 100_000
    assert round(sum(asset["allocation_pct"] for asset in result["allocations"])) == 100
    assert len(result["scenarios"]) == 3


def test_portfolio_simulation_rejects_duplicate_assets():
    with pytest.raises(ValueError, match="Duplicate symbol"):
        simulate_portfolio([
            {"symbol": "TCS", "amount": 1000},
            {"symbol": "TCS", "amount": 2000},
        ])
