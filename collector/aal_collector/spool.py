"""Durable outbox (sqlite3). Events are inserted with INSERT OR IGNORE keyed by event_id, so re-running
the collector over the same exports is idempotent and already-shipped events are never re-sent."""
from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timezone
from typing import Dict, Iterable, List, Optional, Tuple

SCHEMA = """
CREATE TABLE IF NOT EXISTS events (
    event_id   TEXT PRIMARY KEY,
    payload    TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'rejected')),
    attempts   INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE TABLE IF NOT EXISTS ship_log (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    at       TEXT NOT NULL,
    endpoint TEXT,
    outcome  TEXT NOT NULL,
    detail   TEXT
);
"""


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


class Spool:
    def __init__(self, path: str):
        self.path = path
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        self.db = sqlite3.connect(path)
        self.db.executescript(SCHEMA)
        self.db.commit()

    def close(self):
        self.db.close()

    def add(self, envelopes: Iterable[dict]) -> Tuple[int, int]:
        now = _now()
        before = self.db.total_changes
        n = 0
        with self.db:
            for env in envelopes:
                n += 1
                self.db.execute(
                    "INSERT OR IGNORE INTO events (event_id, payload, status, attempts, created_at) "
                    "VALUES (?, ?, 'pending', 0, ?)",
                    (env["event_id"], json.dumps(env, ensure_ascii=False, separators=(",", ":")), now))
        inserted = self.db.total_changes - before
        return inserted, n - inserted

    def pending(self, limit: int) -> List[Tuple[str, str]]:
        cur = self.db.execute("SELECT event_id, payload FROM events WHERE status = 'pending' ORDER BY rowid LIMIT ?",
                              (limit,))
        return cur.fetchall()

    def mark_sent(self, ids: Iterable[str]) -> None:
        with self.db:
            self.db.executemany("UPDATE events SET status = 'sent', attempts = attempts + 1, last_error = NULL "
                                "WHERE event_id = ?", [(i,) for i in ids])

    def mark_rejected(self, items: Iterable[Tuple[str, str]]) -> None:
        with self.db:
            self.db.executemany("UPDATE events SET status = 'rejected', attempts = attempts + 1, last_error = ? "
                                "WHERE event_id = ?", [(err[:4000], i) for i, err in items])

    def mark_failed_attempt(self, ids: Iterable[str], error: str) -> None:
        with self.db:
            self.db.executemany("UPDATE events SET attempts = attempts + 1, last_error = ? WHERE event_id = ?",
                                [(error[:4000], i) for i in ids])

    def log(self, endpoint: Optional[str], outcome: str, detail: str = "") -> None:
        with self.db:
            self.db.execute("INSERT INTO ship_log (at, endpoint, outcome, detail) VALUES (?, ?, ?, ?)",
                            (_now(), endpoint, outcome, detail[:4000]))

    def counts(self) -> Dict[str, int]:
        out = {"pending": 0, "sent": 0, "rejected": 0}
        for status, n in self.db.execute("SELECT status, COUNT(*) FROM events GROUP BY status"):
            out[status] = n
        return out

    def last_error(self) -> Optional[Tuple[str, str, str]]:
        row = self.db.execute("SELECT at, outcome, detail FROM ship_log WHERE outcome != 'ok' "
                              "ORDER BY id DESC LIMIT 1").fetchone()
        return tuple(row) if row else None

    def last_ship(self) -> Optional[Tuple[str, str, str]]:
        row = self.db.execute("SELECT at, outcome, detail FROM ship_log ORDER BY id DESC LIMIT 1").fetchone()
        return tuple(row) if row else None

    def rejected_sample(self, limit: int = 5) -> List[Tuple[str, str]]:
        return self.db.execute("SELECT event_id, last_error FROM events WHERE status = 'rejected' "
                               "ORDER BY rowid DESC LIMIT ?", (limit,)).fetchall()
