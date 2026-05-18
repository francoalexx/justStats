"""Postgres connection + bulk COPY helpers (psycopg v3).

Uses DIRECT_URL for ETL (bypasses pgbouncer; psycopg manages its own pool).
"""
from __future__ import annotations

import logging
import os
from collections.abc import Iterable, Sequence
from contextlib import contextmanager

from psycopg_pool import ConnectionPool

logger = logging.getLogger(__name__)

_pool: ConnectionPool | None = None


def _connection_string() -> str:
    url = os.environ.get("DIRECT_URL") or os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DIRECT_URL (or DATABASE_URL) must be set for ETL")
    return url


def get_pool() -> ConnectionPool:
    global _pool
    if _pool is None:
        _pool = ConnectionPool(_connection_string(), min_size=1, max_size=4, open=True)
    return _pool


@contextmanager
def connection():
    pool = get_pool()
    with pool.connection() as conn:
        yield conn


def copy_rows(
    table: str,
    columns: Sequence[str],
    rows: Iterable[Sequence[object]],
) -> int:
    """Bulk insert via COPY. Returns row count.

    Caller is responsible for committing. Use within a transaction.
    """
    cols_sql = ", ".join(f'"{c}"' for c in columns)
    copy_sql = f'COPY "{table}" ({cols_sql}) FROM STDIN'
    count = 0
    with connection() as conn, conn.cursor() as cur:
        with cur.copy(copy_sql) as copy:
            for row in rows:
                copy.write_row(row)
                count += 1
        conn.commit()
    logger.info("COPY %d rows into %s", count, table)
    return count


def execute(sql: str, params: Sequence[object] | None = None) -> int:
    """Execute a single statement, return rowcount."""
    with connection() as conn, conn.cursor() as cur:
        cur.execute(sql, params)
        conn.commit()
        return cur.rowcount


def fetch_all(sql: str, params: Sequence[object] | None = None) -> list[tuple]:
    with connection() as conn, conn.cursor() as cur:
        cur.execute(sql, params)
        return cur.fetchall()


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.close()
        _pool = None
