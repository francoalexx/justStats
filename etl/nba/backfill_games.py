"""Backfill all NBA games for a season.

Uses leaguegamefinder which returns one row per team-per-game (each game
appears twice). We deduplicate by GAME_ID and merge home/away from MATCHUP.
"""
from __future__ import annotations

import logging
from collections import defaultdict
from datetime import datetime
from typing import Any

from etl.common import db, nba_client

logger = logging.getLogger(__name__)


def _ensure_season(cur, season: str = "2025-26", season_type: str = "Regular") -> str:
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
        (season, season_type, "2025-10-21", "2026-04-12"),
    )
    return cur.fetchone()[0]


def _ensure_team(cur, league_id: str, *, nba_api_id: int, name: str, abbrev: str, city: str) -> str:
    slug = (
        f"{(city or 'na').lower().replace(' ', '-')}-"
        f"{(name or abbrev).lower().replace(' ', '-')}"
    )
    cur.execute(
        """
        INSERT INTO teams (id, league_id, nba_api_id, name, abbreviation, city, slug)
        VALUES (
            'team_' || replace(gen_random_uuid()::text, '-', ''),
            %s, %s, %s, %s, %s, %s
        )
        ON CONFLICT (nba_api_id) DO UPDATE
          SET name = EXCLUDED.name,
              abbreviation = EXCLUDED.abbreviation,
              city = EXCLUDED.city
        RETURNING id
        """,
        (league_id, nba_api_id, name, abbrev, city, slug),
    )
    return cur.fetchone()[0]


def run(season: str = "2025-26", season_type_label: str = "Regular Season") -> int:
    payload = nba_client.league_game_finder(season=season, season_type=season_type_label)
    rs = payload["resultSets"][0]
    headers: list[str] = rs["headers"]
    rows: list[list[Any]] = rs["rowSet"]
    logger.info("leaguegamefinder returned %d team-game rows", len(rows))

    by_game: dict[str, dict[str, Any]] = defaultdict(dict)
    for raw in rows:
        r = dict(zip(headers, raw, strict=False))
        gid = str(r["GAME_ID"])
        matchup = r.get("MATCHUP", "")
        is_home = " vs. " in matchup or " vs " in matchup
        side = "home" if is_home else "away"
        by_game[gid][side] = r
        by_game[gid]["date"] = r["GAME_DATE"]

    inserted = 0
    skipped = 0
    season_type_db = "Regular" if season_type_label == "Regular Season" else season_type_label
    with db.connection() as conn, conn.cursor() as cur:
        cur.execute("SELECT id FROM leagues WHERE code = 'NBA'")
        league_id = cur.fetchone()[0]
        season_id = _ensure_season(cur, season=season, season_type=season_type_db)

        for gid, sides in by_game.items():
            home = sides.get("home")
            away = sides.get("away")
            if not (home and away):
                skipped += 1
                continue
            home_team_id = _ensure_team(
                cur,
                league_id,
                nba_api_id=int(home["TEAM_ID"]),
                name=home["TEAM_NAME"],
                abbrev=home["TEAM_ABBREVIATION"],
                city=home["TEAM_NAME"].rsplit(" ", 1)[0] if " " in home["TEAM_NAME"] else "",
            )
            away_team_id = _ensure_team(
                cur,
                league_id,
                nba_api_id=int(away["TEAM_ID"]),
                name=away["TEAM_NAME"],
                abbrev=away["TEAM_ABBREVIATION"],
                city=away["TEAM_NAME"].rsplit(" ", 1)[0] if " " in away["TEAM_NAME"] else "",
            )
            game_dt = datetime.fromisoformat(sides["date"])
            cur.execute(
                """
                INSERT INTO games (
                    id, league_id, season_id, date, home_team_id, away_team_id,
                    home_score, away_score, nba_api_game_id, status
                )
                VALUES (
                    'game_' || replace(gen_random_uuid()::text, '-', ''),
                    %s, %s, %s, %s, %s, %s, %s, %s, 'Final'
                )
                ON CONFLICT (nba_api_game_id) DO UPDATE
                  SET home_score = EXCLUDED.home_score,
                      away_score = EXCLUDED.away_score,
                      status = EXCLUDED.status
                """,
                (
                    league_id,
                    season_id,
                    game_dt,
                    home_team_id,
                    away_team_id,
                    int(home["PTS"]) if home.get("PTS") is not None else None,
                    int(away["PTS"]) if away.get("PTS") is not None else None,
                    gid,
                ),
            )
            inserted += 1
        conn.commit()
    logger.info("Upserted %d games (skipped %d incomplete)", inserted, skipped)
    return inserted


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    run()
