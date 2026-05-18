"""Milestone #4 orchestrator: full 2025-26 NBA seed.

Order matters: games (creates teams + season) → players → player_game_logs
(needs all three lookup maps) → aggregates.
"""
from __future__ import annotations

import logging
import time

from etl.nba import (
    backfill_game_logs,
    backfill_games,
    backfill_players,
    compute_aggregates,
)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    log = logging.getLogger("seed")

    t0 = time.time()
    log.info("=== 1/4 backfill_games ===")
    n_games = backfill_games.run()

    log.info("=== 2/4 backfill_players ===")
    n_players = backfill_players.run()

    log.info("=== 3/4 backfill_game_logs ===")
    n_logs = backfill_game_logs.run()

    log.info("=== 4/4 compute_aggregates ===")
    compute_aggregates.run()

    log.info(
        "Seed complete in %.1fs — games=%d players=%d game_logs=%d",
        time.time() - t0, n_games, n_players, n_logs,
    )


if __name__ == "__main__":
    main()
