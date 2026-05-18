"""Milestone #4 DoD verification."""
from __future__ import annotations

from etl.common import db


def main() -> None:
    print("== row counts ==")
    for table in (
        "leagues",
        "seasons",
        "teams",
        "players",
        "games",
        "player_game_logs",
        "player_season_averages",
        "standings",
    ):
        n = db.fetch_all(f"SELECT count(*) FROM {table}")[0][0]
        print(f"  {table}: {n}")

    print("\n== top 5 scorers (PlayerSeasonAverage.ppg) ==")
    rows = db.fetch_all(
        """
        SELECT p.full_name, t.abbreviation, psa.gp, round(psa.ppg::numeric, 1) AS ppg,
               round(psa.rpg::numeric, 1), round(psa.apg::numeric, 1)
        FROM player_season_averages psa
        JOIN players p ON p.id = psa.player_id
        LEFT JOIN teams t ON t.id = psa.team_id
        WHERE psa.gp >= 30
        ORDER BY psa.ppg DESC
        LIMIT 5
        """
    )
    for r in rows:
        print(f"  {r[0]:<28} {r[1]:<4} GP={r[2]:<3} PPG={r[3]} RPG={r[4]} APG={r[5]}")

    print("\n== east standings top 5 ==")
    rows = db.fetch_all(
        """
        SELECT t.abbreviation, t.name, s.wins, s.losses, round(s.pct::numeric, 3)
        FROM standings s
        JOIN teams t ON t.id = s.team_id
        ORDER BY s.pct DESC, s.wins DESC
        LIMIT 5
        """
    )
    for r in rows:
        print(f"  {r[0]:<4} {r[1]:<20} {r[2]:>3}-{r[3]:<3} pct={r[4]}")

    print("\n== sample threshold query: games where any player scored 50+ ==")
    rows = db.fetch_all(
        """
        SELECT p.full_name, pgl.pts, pgl.reb, pgl.ast, pgl.game_date::date
        FROM player_game_logs pgl
        JOIN players p ON p.id = pgl.player_id
        WHERE pgl.pts >= 50
        ORDER BY pgl.pts DESC
        LIMIT 5
        """
    )
    for r in rows:
        print(f"  {r[0]:<28} {r[1]} pts {r[2]} reb {r[3]} ast on {r[4]}")


if __name__ == "__main__":
    main()
