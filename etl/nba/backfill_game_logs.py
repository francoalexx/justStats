"""Backfill all player game logs for a season.

Single bulk call to playergamelogs returns ~25k+ rows for a full season.
We then resolve player_id / team_id / opponent_id / game_id via lookup
tables and bulk-insert via psycopg's COPY.
"""
from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from etl.common import db, nba_client

logger = logging.getLogger(__name__)

# psycopg COPY columns (order matters)
COPY_COLUMNS = (
    "id",
    "player_id",
    "game_id",
    "team_id",
    "opponent_id",
    "season_id",
    "game_date",
    "home_away",
    "min",
    "pts",
    "reb",
    "ast",
    "stl",
    "blk",
    "tov",
    "fgm",
    "fga",
    "fg_pct",
    "fg3m",
    "fg3a",
    "fg3_pct",
    "ftm",
    "fta",
    "ft_pct",
    "oreb",
    "dreb",
    "pf",
    "plus_minus",
)


def _opponent_team_id_from_matchup(
    matchup: str,
    team_abbrev_to_id: dict[str, str],
) -> tuple[str | None, str]:
    """Parse 'LAL vs. BOS' or 'LAL @ BOS' to ((opponent_id), home_away)."""
    if " vs. " in matchup or " vs " in matchup:
        # home
        parts = matchup.replace(" vs. ", "|").replace(" vs ", "|").split("|")
        return team_abbrev_to_id.get(parts[1].strip()), "H"
    if " @ " in matchup:
        parts = matchup.split(" @ ")
        return team_abbrev_to_id.get(parts[1].strip()), "A"
    return None, "H"


def _to_int(v: Any) -> int:
    return int(v) if v is not None else 0


def _to_int_or_none(v: Any) -> int | None:
    return int(v) if v is not None else None


def run(season: str = "2025-26", season_type_label: str = "Regular Season") -> int:
    payload = nba_client.player_game_logs(season=season, season_type=season_type_label)
    rs = payload["resultSets"][0]
    headers: list[str] = rs["headers"]
    rows: list[list[Any]] = rs["rowSet"]
    logger.info("playergamelogs returned %d player-game rows", len(rows))

    season_type_db = "Regular" if season_type_label == "Regular Season" else season_type_label

    with db.connection() as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM seasons WHERE year = %s AND season_type = %s",
            (season, season_type_db),
        )
        season_id_row = cur.fetchone()
        if not season_id_row:
            raise RuntimeError(
                f"Season {season} {season_type_db} not found — run backfill_games first"
            )
        season_id = season_id_row[0]

        cur.execute("SELECT nba_api_id, id FROM players")
        player_id_map: dict[int, str] = {int(r[0]): r[1] for r in cur.fetchall()}

        cur.execute("SELECT nba_api_id, id, abbreviation FROM teams")
        team_rows = cur.fetchall()
        team_id_by_api: dict[int, str] = {int(r[0]): r[1] for r in team_rows}
        team_id_by_abbrev: dict[str, str] = {r[2]: r[1] for r in team_rows}

        cur.execute("SELECT nba_api_game_id, id FROM games WHERE season_id = %s", (season_id,))
        game_id_map: dict[str, str] = {r[0]: r[1] for r in cur.fetchall()}

        # Wipe-and-reload for idempotency on game_log rows for this season.
        cur.execute(
            'DELETE FROM player_game_logs WHERE season_id = %s',
            (season_id,),
        )
        deleted = cur.rowcount
        if deleted:
            logger.info("Cleared %d existing rows for season %s", deleted, season)

        # COPY new rows
        cols_sql = ", ".join(f'"{c}"' for c in COPY_COLUMNS)
        copy_sql = f'COPY "player_game_logs" ({cols_sql}) FROM STDIN'
        skipped_unknown = 0
        copied = 0

        with cur.copy(copy_sql) as copy:
            for i, raw in enumerate(rows):
                r = dict(zip(headers, raw, strict=False))
                player_api = int(r["PLAYER_ID"])
                team_api = int(r["TEAM_ID"])
                game_id_api = str(r["GAME_ID"])

                player_id = player_id_map.get(player_api)
                team_id = team_id_by_api.get(team_api)
                game_id = game_id_map.get(game_id_api)
                if not (player_id and team_id and game_id):
                    skipped_unknown += 1
                    continue

                opp_id, home_away = _opponent_team_id_from_matchup(
                    r.get("MATCHUP", ""), team_id_by_abbrev
                )
                if not opp_id:
                    skipped_unknown += 1
                    continue

                # Generate id client-side (COPY can't use server-side defaults)
                row_id = f"pgl_{game_id_api}_{player_api}_{i}"
                game_date = datetime.fromisoformat(r["GAME_DATE"])

                copy.write_row(
                    (
                        row_id,
                        player_id,
                        game_id,
                        team_id,
                        opp_id,
                        season_id,
                        game_date,
                        home_away,
                        _to_int_or_none(r.get("MIN")),
                        _to_int(r.get("PTS")),
                        _to_int(r.get("REB")),
                        _to_int(r.get("AST")),
                        _to_int(r.get("STL")),
                        _to_int(r.get("BLK")),
                        _to_int(r.get("TOV")),
                        _to_int(r.get("FGM")),
                        _to_int(r.get("FGA")),
                        r.get("FG_PCT"),
                        _to_int(r.get("FG3M")),
                        _to_int(r.get("FG3A")),
                        r.get("FG3_PCT"),
                        _to_int(r.get("FTM")),
                        _to_int(r.get("FTA")),
                        r.get("FT_PCT"),
                        _to_int(r.get("OREB")),
                        _to_int(r.get("DREB")),
                        _to_int(r.get("PF")),
                        _to_int_or_none(r.get("PLUS_MINUS")),
                    )
                )
                copied += 1
        conn.commit()

    logger.info(
        "COPY'd %d player_game_logs (skipped %d with unknown player/team/game)",
        copied,
        skipped_unknown,
    )
    return copied


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    run()
