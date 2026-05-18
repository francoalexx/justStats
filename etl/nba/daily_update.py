"""Daily 6 AM ET: fetch yesterday's games and upsert.

Milestone #3 ships a minimal smoke path: fetch ScoreboardV3 for a target date
and upsert the teams + games into Postgres. The full daily flow (player game
logs, aggregates, fallback wiring) ships in milestone #4.
"""
from __future__ import annotations

import argparse
import logging
import sys
from datetime import UTC, datetime, timedelta

from etl.common import db, nba_client

logger = logging.getLogger(__name__)


def yesterday_iso() -> str:
    return (datetime.now(UTC) - timedelta(days=1)).date().isoformat()


def upsert_team(cur, *, nba_api_id: int, name: str, abbreviation: str, city: str) -> str:
    """Upsert team by nba_api_id. Returns CUID."""
    slug = f"{city.lower().replace(' ', '-')}-{name.lower().replace(' ', '-')}"
    cur.execute(
        """
        INSERT INTO teams (id, league_id, nba_api_id, name, abbreviation, city, slug)
        VALUES (
            'team_' || replace(gen_random_uuid()::text, '-', ''),
            (SELECT id FROM leagues WHERE code = 'NBA'),
            %s, %s, %s, %s, %s
        )
        ON CONFLICT (nba_api_id) DO UPDATE
          SET name = EXCLUDED.name,
              abbreviation = EXCLUDED.abbreviation,
              city = EXCLUDED.city
        RETURNING id
        """,
        (nba_api_id, name, abbreviation, city, slug),
    )
    row = cur.fetchone()
    return row[0]


def upsert_game(
    cur,
    *,
    nba_api_game_id: str,
    season_id: str,
    game_date: datetime,
    home_team_id: str,
    away_team_id: str,
    home_score: int | None,
    away_score: int | None,
    status: str,
    arena: str | None,
) -> str:
    cur.execute(
        """
        INSERT INTO games (
            id, league_id, season_id, date, home_team_id, away_team_id,
            home_score, away_score, nba_api_game_id, status, arena
        )
        VALUES (
            'game_' || replace(gen_random_uuid()::text, '-', ''),
            (SELECT id FROM leagues WHERE code = 'NBA'),
            %s, %s, %s, %s, %s, %s, %s, %s, %s
        )
        ON CONFLICT (nba_api_game_id) DO UPDATE
          SET date = EXCLUDED.date,
              home_score = EXCLUDED.home_score,
              away_score = EXCLUDED.away_score,
              status = EXCLUDED.status
        RETURNING id
        """,
        (
            season_id,
            game_date,
            home_team_id,
            away_team_id,
            home_score,
            away_score,
            nba_api_game_id,
            status,
            arena,
        ),
    )
    return cur.fetchone()[0]


def ensure_season(cur, year: str = "2025-26", season_type: str = "Regular") -> str:
    """Idempotent season row for current NBA year."""
    cur.execute(
        """
        INSERT INTO seasons (id, league_id, year, season_type, start_date, end_date)
        VALUES (
            'season_' || replace(gen_random_uuid()::text, '-', ''),
            (SELECT id FROM leagues WHERE code = 'NBA'),
            %s, %s, %s, %s
        )
        ON CONFLICT (league_id, year, season_type) DO UPDATE
          SET start_date = EXCLUDED.start_date
        RETURNING id
        """,
        (year, season_type, "2025-10-21", "2026-04-12"),
    )
    return cur.fetchone()[0]


def ingest_scoreboard(payload: dict, *, target_date: str) -> int:
    """Insert teams + games from a ScoreboardV3 payload. Returns games inserted."""
    games = payload.get("scoreboard", {}).get("games", [])
    if not games:
        logger.warning(
            "ScoreboardV3 returned 0 games for %s — V3 endpoint integrity check failed?",
            target_date,
        )
        return 0

    inserted = 0
    with db.connection() as conn, conn.cursor() as cur:
        season_id = ensure_season(cur)
        for g in games:
            home = g["homeTeam"]
            away = g["awayTeam"]
            home_id = upsert_team(
                cur,
                nba_api_id=int(home["teamId"]),
                name=home.get("teamName", ""),
                abbreviation=home.get("teamTricode", ""),
                city=home.get("teamCity", ""),
            )
            away_id = upsert_team(
                cur,
                nba_api_id=int(away["teamId"]),
                name=away.get("teamName", ""),
                abbreviation=away.get("teamTricode", ""),
                city=away.get("teamCity", ""),
            )
            game_dt = datetime.fromisoformat(g["gameTimeUTC"].replace("Z", "+00:00"))
            upsert_game(
                cur,
                nba_api_game_id=str(g["gameId"]),
                season_id=season_id,
                game_date=game_dt,
                home_team_id=home_id,
                away_team_id=away_id,
                home_score=home.get("score"),
                away_score=away.get("score"),
                status=g.get("gameStatusText", "Scheduled").strip(),
                arena=(g.get("arena") or {}).get("arenaName"),
            )
            inserted += 1
        conn.commit()
    return inserted


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--date", default=yesterday_iso(), help="YYYY-MM-DD")
    args = parser.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    logger.info("Fetching ScoreboardV3 for %s", args.date)
    payload = nba_client.scoreboard_v3(args.date)
    count = ingest_scoreboard(payload, target_date=args.date)
    logger.info("Ingested %d game(s) for %s", count, args.date)
    return 0


if __name__ == "__main__":
    sys.exit(main())
