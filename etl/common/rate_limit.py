"""Token-bucket-ish sleeper for nba_api requests.

stats.nba.com tolerates ~1 req/sec from a polite client. We use 600ms as the
canonical interval (matches the plan's research-backed value).
"""
from __future__ import annotations

import time
from threading import Lock

_DEFAULT_INTERVAL_SECONDS = 0.6


class RateLimiter:
    def __init__(self, min_interval_seconds: float = _DEFAULT_INTERVAL_SECONDS) -> None:
        self._min_interval = min_interval_seconds
        self._last_call = 0.0
        self._lock = Lock()

    def wait(self) -> None:
        with self._lock:
            now = time.monotonic()
            elapsed = now - self._last_call
            if elapsed < self._min_interval:
                time.sleep(self._min_interval - elapsed)
            self._last_call = time.monotonic()


_default = RateLimiter()


def wait() -> None:
    _default.wait()
