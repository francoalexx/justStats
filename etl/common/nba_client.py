"""Thin wrapper over nba_api with browser-shaped headers and retries.

stats.nba.com aggressively blocks plain SDK traffic; the headers below mirror
what a real browser sends.
"""
from __future__ import annotations

import logging
import os
from typing import Any

from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential_jitter,
)

from . import rate_limit

logger = logging.getLogger(__name__)

USER_AGENT = os.environ.get(
    "NBA_USER_AGENT",
    "JustStats/1.0 (contact: alexifranco88@gmail.com)",
)

_RETRY = retry(
    stop=stop_after_attempt(5),
    wait=wait_exponential_jitter(initial=1.0, max=30.0),
    retry=retry_if_exception_type((ConnectionError, TimeoutError)),
    reraise=True,
)


def _apply_headers() -> None:
    """Set User-Agent + browser-style headers stats.nba.com expects."""
    from nba_api.stats.library import http

    if getattr(http.NBAStatsHTTP, "_juststats_ua_applied", False):
        return
    http.NBAStatsHTTP.headers["User-Agent"] = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    )
    http.NBAStatsHTTP.headers["Referer"] = "https://www.nba.com/"
    http.NBAStatsHTTP.headers["Origin"] = "https://www.nba.com"
    http.NBAStatsHTTP.headers["Accept"] = "application/json, text/plain, */*"
    http.NBAStatsHTTP.headers["Accept-Language"] = "en-US,en;q=0.9"
    http.NBAStatsHTTP.headers["x-nba-stats-origin"] = "stats"
    http.NBAStatsHTTP.headers["x-nba-stats-token"] = "true"
    http.NBAStatsHTTP._juststats_ua_applied = True  # noqa: SLF001


def validate_scoreboard_payload(payload: dict[str, Any], *, game_date: str) -> None:
    games = payload.get("scoreboard", {}).get("games", [])
    if not isinstance(games, list):
        raise AssertionError(
            f"ScoreboardV3 returned non-list games for {game_date}: {type(games)}"
        )


@_RETRY
def scoreboard_v3(game_date: str, league_id: str = "00") -> dict[str, Any]:
    """Fetch ScoreboardV3 for a date (YYYY-MM-DD)."""
    _apply_headers()
    rate_limit.wait()
    from nba_api.stats.endpoints import scoreboardv3

    resp = scoreboardv3.ScoreboardV3(game_date=game_date, league_id=league_id)
    payload = resp.get_dict()
    validate_scoreboard_payload(payload, game_date=game_date)
    return payload


@_RETRY
def box_score_traditional_v3(game_id: str) -> dict[str, Any]:
    _apply_headers()
    rate_limit.wait()
    from nba_api.stats.endpoints import boxscoretraditionalv3

    return boxscoretraditionalv3.BoxScoreTraditionalV3(game_id=game_id).get_dict()


@_RETRY
def common_all_players(season: str, is_only_current_season: int = 0) -> dict[str, Any]:
    _apply_headers()
    rate_limit.wait()
    from nba_api.stats.endpoints import commonallplayers

    return commonallplayers.CommonAllPlayers(
        season=season,
        is_only_current_season=is_only_current_season,
    ).get_dict()


@_RETRY
def common_player_info(player_id: int) -> dict[str, Any]:
    _apply_headers()
    rate_limit.wait()
    from nba_api.stats.endpoints import commonplayerinfo

    return commonplayerinfo.CommonPlayerInfo(player_id=player_id).get_dict()


@_RETRY
def league_game_finder(season: str, season_type: str = "Regular Season") -> dict[str, Any]:
    _apply_headers()
    rate_limit.wait()
    from nba_api.stats.endpoints import leaguegamefinder

    return leaguegamefinder.LeagueGameFinder(
        season_nullable=season,
        season_type_nullable=season_type,
        league_id_nullable="00",
    ).get_dict()


@_RETRY
def player_game_logs(season: str, season_type: str = "Regular Season") -> dict[str, Any]:
    """Bulk endpoint: ALL player game logs for the season in one call."""
    _apply_headers()
    rate_limit.wait()
    from nba_api.stats.endpoints import playergamelogs

    return playergamelogs.PlayerGameLogs(
        season_nullable=season,
        season_type_nullable=season_type,
        league_id_nullable="00",
    ).get_dict()


@_RETRY
def league_standings_v3(season: str) -> dict[str, Any]:
    _apply_headers()
    rate_limit.wait()
    from nba_api.stats.endpoints import leaguestandingsv3

    return leaguestandingsv3.LeagueStandingsV3(
        season=season,
        league_id="00",
    ).get_dict()
