"""ingest_scoreboard logic tests using the fixture payload (no network, no DB).

Verifies the SQL-side helpers receive correctly-shaped data. The DB itself is
exercised by the live smoke flow in scripts/etl-smoke (milestone #3 DoD).
"""
from __future__ import annotations

import json
from pathlib import Path

from etl.nba import daily_update

FIXTURE = Path(__file__).parent / "fixtures" / "scoreboard_v3_sample.json"


def test_ingest_scoreboard_iterates_games(mocker):
    payload = json.loads(FIXTURE.read_text(encoding="utf-8"))

    fake_cur = mocker.MagicMock()
    fake_cur.fetchone.side_effect = [
        ("season_x",),  # ensure_season
        ("team_home",),  # upsert_team home
        ("team_away",),  # upsert_team away
        ("game_one",),  # upsert_game
    ]
    fake_conn = mocker.MagicMock()
    fake_conn.cursor.return_value.__enter__.return_value = fake_cur

    mocker.patch.object(
        daily_update.db,
        "connection",
        return_value=mocker.MagicMock(__enter__=lambda s: fake_conn, __exit__=lambda *a: None),
    )

    count = daily_update.ingest_scoreboard(payload, target_date="2025-11-15")
    assert count == 1
    assert fake_cur.execute.call_count == 4  # season + 2 teams + 1 game
    fake_conn.commit.assert_called_once()
