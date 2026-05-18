"""nba_client tests — never hit the real API."""
from __future__ import annotations

import json
from pathlib import Path

import pytest

from etl.common import nba_client

FIXTURE_DIR = Path(__file__).parent / "fixtures"


def load_fixture(name: str) -> dict:
    return json.loads((FIXTURE_DIR / name).read_text(encoding="utf-8"))


def test_validate_scoreboard_accepts_valid_fixture():
    payload = load_fixture("scoreboard_v3_sample.json")
    nba_client.validate_scoreboard_payload(payload, game_date="2025-11-15")
    games = payload["scoreboard"]["games"]
    assert isinstance(games, list)
    assert games[0]["homeTeam"]["teamTricode"] == "LAL"


def test_validate_scoreboard_rejects_non_list_games():
    bad_payload = {"scoreboard": {"games": None}}
    with pytest.raises(AssertionError, match="non-list games"):
        nba_client.validate_scoreboard_payload(bad_payload, game_date="2025-11-15")


def test_user_agent_uses_juststats_default():
    assert "JustStats" in nba_client.USER_AGENT
