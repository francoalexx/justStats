"""Recompute PlayerSeasonAverage + Standing from raw game logs.

Pure SQL GROUP BY — no API calls. Idempotent: deletes + reinserts for the
target season.
"""
from __future__ import annotations

import argparse
import logging
import sys

from etl.common import db

logger = logging.getLogger(__name__)


SEASON_AVG_SQL = """
INSERT INTO player_season_averages (
    id, player_id, season_id, team_id, gp, mpg, ppg, rpg, apg, spg, bpg, topg,
    fg_pct, fg3_pct, ft_pct
)
SELECT
    'psa_' || replace(gen_random_uuid()::text, '-', ''),
    pgl.player_id,
    pgl.season_id,
    -- most-recent team in the season
    (
        SELECT team_id
        FROM player_game_logs px
        WHERE px.player_id = pgl.player_id AND px.season_id = pgl.season_id
        ORDER BY game_date DESC
        LIMIT 1
    ) AS team_id,
    COUNT(*)::int AS gp,
    AVG(pgl.min)::float AS mpg,
    AVG(pgl.pts)::float AS ppg,
    AVG(pgl.reb)::float AS rpg,
    AVG(pgl.ast)::float AS apg,
    AVG(pgl.stl)::float AS spg,
    AVG(pgl.blk)::float AS bpg,
    AVG(pgl.tov)::float AS topg,
    CASE WHEN SUM(pgl.fga) > 0 THEN SUM(pgl.fgm)::float / SUM(pgl.fga) END AS fg_pct,
    CASE WHEN SUM(pgl.fg3a) > 0 THEN SUM(pgl.fg3m)::float / SUM(pgl.fg3a) END AS fg3_pct,
    CASE WHEN SUM(pgl.fta) > 0 THEN SUM(pgl.ftm)::float / SUM(pgl.fta) END AS ft_pct
FROM player_game_logs pgl
WHERE pgl.season_id = %s
GROUP BY pgl.player_id, pgl.season_id
ON CONFLICT (player_id, season_id) DO UPDATE
  SET team_id = EXCLUDED.team_id,
      gp = EXCLUDED.gp,
      mpg = EXCLUDED.mpg,
      ppg = EXCLUDED.ppg,
      rpg = EXCLUDED.rpg,
      apg = EXCLUDED.apg,
      spg = EXCLUDED.spg,
      bpg = EXCLUDED.bpg,
      topg = EXCLUDED.topg,
      fg_pct = EXCLUDED.fg_pct,
      fg3_pct = EXCLUDED.fg3_pct,
      ft_pct = EXCLUDED.ft_pct;
"""


STANDINGS_SQL = """
WITH per_team AS (
    SELECT
        g.season_id,
        team_id,
        SUM(CASE WHEN won THEN 1 ELSE 0 END)::int AS wins,
        SUM(CASE WHEN won THEN 0 ELSE 1 END)::int AS losses
    FROM (
        SELECT g.season_id, g.home_team_id AS team_id,
               (g.home_score > g.away_score) AS won
        FROM games g WHERE g.season_id = %(sid)s AND g.status = 'Final'
        UNION ALL
        SELECT g.season_id, g.away_team_id AS team_id,
               (g.away_score > g.home_score) AS won
        FROM games g WHERE g.season_id = %(sid)s AND g.status = 'Final'
    ) g
    GROUP BY g.season_id, team_id
)
INSERT INTO standings (id, season_id, team_id, wins, losses, pct)
SELECT
    'st_' || replace(gen_random_uuid()::text, '-', ''),
    season_id, team_id, wins, losses,
    CASE WHEN (wins + losses) > 0 THEN wins::float / (wins + losses) ELSE 0 END
FROM per_team
ON CONFLICT (season_id, team_id) DO UPDATE
  SET wins = EXCLUDED.wins,
      losses = EXCLUDED.losses,
      pct = EXCLUDED.pct;
"""


def run(season: str = "2025-26", season_type: str = "Regular") -> None:
    with db.connection() as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM seasons WHERE year = %s AND season_type = %s",
            (season, season_type),
        )
        row = cur.fetchone()
        if row is None:
            raise RuntimeError(f"Season not found: {season} / {season_type}")
        season_id = row[0]

        cur.execute(SEASON_AVG_SQL, (season_id,))
        logger.info("Recomputed PlayerSeasonAverage for season %s", season)

        cur.execute(STANDINGS_SQL, {"sid": season_id})
        logger.info("Recomputed Standings for season %s", season)

        conn.commit()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--season", default="2025-26")
    parser.add_argument("--season-type", default="Regular")
    args = parser.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    run(season=args.season, season_type=args.season_type)
    return 0


if __name__ == "__main__":
    sys.exit(main())
