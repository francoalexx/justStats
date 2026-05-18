"""Verify the milestone #3 live ingest landed in Neon."""
from __future__ import annotations

from etl.common import db


def main() -> None:
    print("teams:", db.fetch_all("SELECT count(*) FROM teams")[0][0])
    print("games:", db.fetch_all("SELECT count(*) FROM games")[0][0])
    print("seasons:", db.fetch_all("SELECT year, season_type FROM seasons"))
    rows = db.fetch_all(
        """
        SELECT g.nba_api_game_id,
               ht.abbreviation,
               at.abbreviation,
               g.home_score,
               g.away_score,
               g.status
        FROM games g
        JOIN teams ht ON ht.id = g.home_team_id
        JOIN teams at ON at.id = g.away_team_id
        ORDER BY g.date DESC
        """
    )
    for r in rows:
        print(" ", r)


if __name__ == "__main__":
    main()
