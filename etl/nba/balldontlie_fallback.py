"""balldontlie.io secondary data source.

Hit only when nba_api returns 429/5xx for N consecutive calls. When triggered,
flag stored in Upstash Redis so the app shows a "partial data" banner.

Stub for now: real implementation lands when daily_update.py wires the
fallback path (milestone #4).
"""
from __future__ import annotations

import logging
import os

import requests
from tenacity import retry, stop_after_attempt, wait_exponential_jitter

logger = logging.getLogger(__name__)

_BASE_URL = "https://api.balldontlie.io/v1"


def _api_key() -> str:
    key = os.environ.get("BALLDONTLIE_API_KEY", "")
    if not key:
        raise RuntimeError("BALLDONTLIE_API_KEY is not set")
    return key


@retry(stop=stop_after_attempt(3), wait=wait_exponential_jitter(initial=1.0, max=10.0))
def fetch_games_for_date(game_date: str) -> list[dict]:
    """Return list of games for YYYY-MM-DD via balldontlie."""
    resp = requests.get(
        f"{_BASE_URL}/games",
        params={"dates[]": game_date, "per_page": 100},
        headers={"Authorization": _api_key()},
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json().get("data", [])
