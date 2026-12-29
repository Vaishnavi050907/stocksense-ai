from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any, Protocol

from .data import COMPANY_BY_SYMBOL, COMPANIES

_IST = timezone(timedelta(hours=5, minutes=30))
_INDEX_BASES = {
    "NIFTY 50": 18_400.0,
    "SENSEX": 62_500.0,
    "BANK NIFTY": 41_800.0,
}


class MarketDataProvider(Protocol):
    name: str

    def get_indices(self) -> dict[str, Any]: ...

    def search_companies(self, query: str, limit: int = 10) -> list[dict[str, Any]]: ...

    def get_stock(self, symbol: str) -> dict[str, Any] | None: ...

    def get_stock_history(self, symbol: str, days: int = 30) -> dict[str, Any] | None: ...


def _stable_number(key: str, modulus: int) -> int:
    digest = hashlib.sha256(f"stocksense-demo-v1:{key}".encode("utf-8")).digest()
    return int.from_bytes(digest[:8], "big") % modulus


def normalize_symbol(symbol: str) -> str:
    normalized = symbol.strip().upper()
    for prefix in ("NSE:", "BSE:"):
        if normalized.startswith(prefix):
            normalized = normalized[len(prefix):]
    for suffix in (".NS", ".BO"):
        if normalized.endswith(suffix):
            normalized = normalized[:-len(suffix)]
    return normalized


def _market_session_status(now: datetime) -> str:
    if now.weekday() >= 5:
        return "Closed"
    market_open = now.replace(hour=9, minute=15, second=0, microsecond=0)
    market_close = now.replace(hour=15, minute=30, second=0, microsecond=0)
    return "Open" if market_open <= now < market_close else "Closed"


class DemoMarketDataProvider:
    name = "StockSense deterministic demo provider"
    data_status = "synthetic_demo_only"
    is_live = False

    def get_indices(self) -> dict[str, Any]:
        now = datetime.now(_IST)
        indices = []
        for symbol, base in _INDEX_BASES.items():
            sample_change_pct = (_stable_number(f"{symbol}:change", 401) - 200) / 100
            last = round(base + _stable_number(f"{symbol}:level", 100_000) / 100, 2)
            previous_close = round(last / (1 + sample_change_pct / 100), 2)
            change = round(last - previous_close, 2)
            change_pct = round(change / previous_close * 100, 2)
            day_range_pct = 0.3 + _stable_number(f"{symbol}:range", 121) / 100
            day_high = round(max(last, previous_close) * (1 + day_range_pct / 100), 2)
            day_low = round(min(last, previous_close) * (1 - day_range_pct / 100), 2)
            indices.append({
                "symbol": symbol,
                "last": last,
                "previous_close": previous_close,
                "change": change,
                "change_pct": change_pct,
                "day_high": day_high,
                "day_low": day_low,
                "market_status": _market_session_status(now),
                "market_status_note": "Demo clock estimate from weekdays and standard session hours; exchange holidays are not checked.",
                "updated_at": now.isoformat(),
                "source": self.name,
                "data_status": self.data_status,
                "is_live": self.is_live,
            })
        return {
            "status": self.data_status,
            "is_live": self.is_live,
            "provider": self.name,
            "updated_at": now.isoformat(),
            "message": "DEMO DATA – NOT LIVE MARKET DATA. Index values are deterministic synthetic samples and do not represent exchange quotes.",
            "indices": indices,
        }

    def search_companies(self, query: str, limit: int = 10) -> list[dict[str, Any]]:
        normalized = query.strip().casefold()
        if not normalized:
            return []
        symbol_query = normalize_symbol(query).casefold()

        matches = [
            company for company in COMPANIES
            if (symbol_query and symbol_query in company.symbol.casefold()) or normalized in company.name.casefold()
        ]
        matches.sort(key=lambda company: (
            not symbol_query or company.symbol.casefold() != symbol_query,
            not symbol_query or not company.symbol.casefold().startswith(symbol_query),
            not company.name.casefold().startswith(normalized),
            company.name.casefold(),
        ))
        return [
            {
                "symbol": company.symbol,
                "name": company.name,
                "sector": company.sector,
                "exchange": "NSE · BSE",
                "exchanges": ["NSE", "BSE"],
                "directory_status": "sample_reference_not_exchange_verified",
            }
            for company in matches[:limit]
        ]

    def get_stock(self, symbol: str) -> dict[str, Any] | None:
        company = COMPANY_BY_SYMBOL.get(normalize_symbol(symbol))
        if company is None:
            return None

        seed = company.symbol
        price = round(100 + _stable_number(f"{seed}:price", 490_001) / 100, 2)
        sample_change_pct = (_stable_number(f"{seed}:change", 2_001) - 1_000) / 100
        previous_close = round(price / (1 + sample_change_pct / 100), 2)
        change = round(price - previous_close, 2)
        change_pct = round(change / previous_close * 100, 2)
        day_range_pct = 0.4 + _stable_number(f"{seed}:range", 151) / 100
        day_high = round(max(price, previous_close) * (1 + day_range_pct / 100), 2)
        day_low = round(min(price, previous_close) * (1 - day_range_pct / 100), 2)
        pe_ratio = round(12 + _stable_number(f"{seed}:pe", 4_801) / 100, 2)
        eps = round(price / pe_ratio, 2)
        revenue = 5_000_000_000 + _stable_number(f"{seed}:revenue", 950_000_000_001)
        net_profit = round(revenue * (0.04 + _stable_number(f"{seed}:margin", 2_001) / 10_000))

        return {
            "symbol": company.symbol,
            "company_name": company.name,
            "sector": company.sector,
            "exchange": "NSE · BSE",
            "exchanges": ["NSE", "BSE"],
            "directory_status": "sample_reference_not_exchange_verified",
            "quote": {
                "price": price,
                "previous_close": previous_close,
                "change": change,
                "change_pct": change_pct,
                "day_high": day_high,
                "day_low": day_low,
                "volume": 50_000 + _stable_number(f"{seed}:volume", 4_950_001),
            },
            "fundamentals": {
                "market_cap": 1_000_000_000 + _stable_number(f"{seed}:market-cap", 9_000_000_001),
                "pe_ratio": pe_ratio,
                "eps": eps,
                "revenue": revenue,
                "net_profit": net_profit,
                "roe_pct": round(5 + _stable_number(f"{seed}:roe", 2_001) / 100, 2),
                "debt_to_equity": round(_stable_number(f"{seed}:debt-equity", 201) / 100, 2),
                "period": "Synthetic demo values; no financial reporting period",
            },
            "updated_at": datetime.now(_IST).isoformat(),
            "provider": self.name,
            "data_status": self.data_status,
            "is_live": self.is_live,
            "disclaimer": "All prices, volume, fundamentals, and historical values are synthetic demonstrations, not verified company or exchange data.",
        }

    def get_stock_history(self, symbol: str, days: int = 30) -> dict[str, Any] | None:
        company = COMPANY_BY_SYMBOL.get(normalize_symbol(symbol))
        if company is None:
            return None

        stock = self.get_stock(company.symbol)
        if stock is None:
            return None
        latest_price = stock["quote"]["price"]
        today = datetime.now(_IST).date()
        points = []
        for offset in range(days - 1, -1, -1):
            day = today - timedelta(days=offset)
            variation = (_stable_number(f"{company.symbol}:history:{day.isoformat()}", 1_601) - 800) / 10_000
            close = round(latest_price * (1 + variation), 2)
            prior_variation = (_stable_number(f"{company.symbol}:open:{day.isoformat()}", 401) - 200) / 10_000
            open_price = round(close * (1 + prior_variation), 2)
            spread = 0.002 + _stable_number(f"{company.symbol}:spread:{day.isoformat()}", 101) / 10_000
            points.append({
                "date": day.isoformat(),
                "open": open_price,
                "high": round(max(open_price, close) * (1 + spread), 2),
                "low": round(min(open_price, close) * (1 - spread), 2),
                "close": close,
                "volume": 50_000 + _stable_number(f"{company.symbol}:volume:{day.isoformat()}", 4_950_001),
            })
        return {
            "symbol": company.symbol,
            "history": points,
            "provider": self.name,
            "data_status": self.data_status,
            "is_live": self.is_live,
            "disclaimer": "Synthetic demonstration history; not historical exchange prices.",
        }


def create_market_data_provider(provider_name: str = "demo") -> MarketDataProvider:
    if provider_name.strip().casefold() == "demo":
        return DemoMarketDataProvider()
    raise ValueError(f"Unsupported market-data provider {provider_name!r}. Add an authorized adapter before selecting it.")
