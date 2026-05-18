"""Backfill NBA players for the current season.

Strategy: one bulk call to commonallplayers (is_only_current_season=1).
Skips per-player commonplayerinfo (position/draft/height) — that runs as a
separate slower enrichment job later. For the search MVP we only need
player_id, full_name, slug, current_team_id.
"""
from __future__ import annotations

import logging
from typing import Any

from etl.common import db, nba_client

logger = logging.getLogger(__name__)


def slugify(full_name: str, nba_api_id: int) -> str:
    base = (
        full_name.lower()
        .replace("'", "")
        .replace(".", "")
        .replace(",", "")
        .replace(" ", "-")
    )
    base = "".join(c if (c.isalnum() or c == "-") else "" for c in base)
    return f"{base}-{nba_api_id}"


def _row_dict(headers: list[str], row: list[Any]) -> dict[str, Any]:
    return dict(zip(headers, row, strict=False))


def run(season: str = "2025-26") -> int:
    payload = nba_client.common_all_players(season=season, is_only_current_season=1)
    rs = payload["resultSets"][0]
    headers: list[str] = rs["headers"]
    rows: list[list[Any]] = rs["rowSet"]
    logger.info("commonallplayers returned %d players for %s", len(rows), season)

    inserted = 0
    with db.connection() as conn, conn.cursor() as cur:
        cur.execute("SELECT id FROM leagues WHERE code = 'NBA'")
        league_id = cur.fetchone()[0]

        for raw in rows:
            r = _row_dict(headers, raw)
            person_id = int(r["PERSON_ID"])
            full_name = r["DISPLAY_FIRST_LAST"]
            first, _, last = full_name.partition(" ")
            team_api_id = r.get("TEAM_ID")
            roster_status = r.get("ROSTERSTATUS", 1)

            current_team_id = None
            if team_api_id:
                cur.execute(
                    'SELECT id FROM teams WHERE nba_api_id = %s',
                    (int(team_api_id),),
                )
                row = cur.fetchone()
                current_team_id = row[0] if row else None

            cur.execute(
                """
                INSERT INTO players (
                    id, league_id, nba_api_id, first_name, last_name, full_name,
                    slug, active, current_team_id
                )
                VALUES (
                    'player_' || replace(gen_random_uuid()::text, '-', ''),
                    %s, %s, %s, %s, %s, %s, %s, %s
                )
                ON CONFLICT (nba_api_id) DO UPDATE
                  SET first_name = EXCLUDED.first_name,
                      last_name = EXCLUDED.last_name,
                      full_name = EXCLUDED.full_name,
                      slug = EXCLUDED.slug,
                      active = EXCLUDED.active,
                      current_team_id = EXCLUDED.current_team_id
                """,
                (
                    league_id,
                    person_id,
                    first or full_name,
                    last or "",
                    full_name,
                    slugify(full_name, person_id),
                    bool(roster_status),
                    current_team_id,
                ),
            )
            inserted += 1
        conn.commit()
    logger.info("Upserted %d players", inserted)
    return inserted


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    run()
