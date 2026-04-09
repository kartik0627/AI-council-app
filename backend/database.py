"""
SQLite database layer for the Acquisitions deal tracker.
Handles schema creation, deal insertion with deduplication, and querying.
"""

import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from contextlib import contextmanager

DB_PATH = Path(__file__).parent.parent / "deals.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS deals (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    url             TEXT    NOT NULL UNIQUE,
    title           TEXT    NOT NULL,
    source          TEXT    NOT NULL,
    snippet         TEXT,
    signal          TEXT,
    author          TEXT,
    points          INTEGER DEFAULT 0,
    comments        INTEGER DEFAULT 0,
    deal_date       TEXT,
    industry        TEXT,
    fit_score       INTEGER,
    fit_reason      TEXT,
    notes           TEXT,
    contacted       INTEGER DEFAULT 0,
    first_seen      TEXT    NOT NULL,
    last_seen       TEXT    NOT NULL,
    scan_run_id     INTEGER
);

CREATE TABLE IF NOT EXISTS scan_runs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at      TEXT    NOT NULL,
    completed_at    TEXT,
    days_window     INTEGER,
    total_found     INTEGER DEFAULT 0,
    new_deals       INTEGER DEFAULT 0,
    duplicates      INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS deliberations (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    question        TEXT    NOT NULL,
    consensus       TEXT,
    agreement_level TEXT,
    created_at      TEXT    NOT NULL
);
"""

INDUSTRIES = [
    "Accounting / Bookkeeping",
    "B2B Services",
    "Distribution",
    "Service-based",
    "Other",
]


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    """Create tables if they don't exist."""
    with get_conn() as conn:
        conn.executescript(SCHEMA)


# ── Scan runs ─────────────────────────────────────────────────────────────────

def start_scan_run(days_window: int) -> int:
    """Create a scan_run record and return its id."""
    with get_conn() as conn:
        cursor = conn.execute(
            "INSERT INTO scan_runs (started_at, days_window) VALUES (?, ?)",
            (_now(), days_window),
        )
        return cursor.lastrowid


def finish_scan_run(run_id: int, total: int, new: int, dupes: int):
    """Mark a scan run complete with final counts."""
    with get_conn() as conn:
        conn.execute(
            """UPDATE scan_runs
               SET completed_at = ?, total_found = ?, new_deals = ?, duplicates = ?
               WHERE id = ?""",
            (_now(), total, new, dupes, run_id),
        )


# ── Deals ─────────────────────────────────────────────────────────────────────

def upsert_deal(deal: dict, scan_run_id: int | None = None) -> tuple[bool, int]:
    """
    Insert a deal if its URL hasn't been seen before.
    Returns (is_new, deal_id).
    """
    now = _now()
    with get_conn() as conn:
        existing = conn.execute(
            "SELECT id FROM deals WHERE url = ?", (deal["url"],)
        ).fetchone()

        if existing:
            conn.execute(
                "UPDATE deals SET last_seen = ? WHERE url = ?",
                (now, deal["url"]),
            )
            return False, existing["id"]

        cursor = conn.execute(
            """INSERT INTO deals
               (url, title, source, snippet, signal, author, points, comments,
                deal_date, first_seen, last_seen, scan_run_id, is_ma,
                asking_price, ebitda, location)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                deal.get("url", ""),
                deal.get("title", "")[:300],
                deal.get("source", ""),
                deal.get("snippet", "")[:500],
                deal.get("signal", ""),
                deal.get("author", ""),
                deal.get("points", 0),
                deal.get("comments", 0),
                deal.get("date", ""),
                now,
                now,
                scan_run_id,
                1 if deal.get("is_ma") else 0,
                deal.get("asking_price", ""),
                deal.get("ebitda", ""),
                deal.get("location", ""),
            ),
        )
        return True, cursor.lastrowid


def set_industry(deal_id: int, industry: str, fit_score: int | None = None, fit_reason: str = ""):
    """Update the industry tag, fit score, and reason for a deal."""
    with get_conn() as conn:
        conn.execute(
            "UPDATE deals SET industry = ?, fit_score = ?, fit_reason = ? WHERE id = ?",
            (industry, fit_score, fit_reason, deal_id),
        )


def set_notes(deal_id: int, notes: str):
    """Save buyer notes on a deal."""
    with get_conn() as conn:
        conn.execute("UPDATE deals SET notes = ? WHERE id = ?", (notes, deal_id))


def mark_contacted(deal_id: int):
    """Flag a deal as contacted."""
    with get_conn() as conn:
        conn.execute("UPDATE deals SET contacted = 1 WHERE id = ?", (deal_id,))


# ── Queries ───────────────────────────────────────────────────────────────────

def get_deals(
    industry: str | None = None,
    source: str | None = None,
    min_fit: int | None = None,
    days: int | None = None,
    limit: int = 200,
) -> list[dict]:
    """Query stored deals with optional filters."""
    clauses = []
    params: list = []

    if industry:
        clauses.append("industry = ?")
        params.append(industry)
    if source:
        clauses.append("source = ?")
        params.append(source)
    if min_fit is not None:
        clauses.append("fit_score >= ?")
        params.append(min_fit)
    if days:
        clauses.append("first_seen >= datetime('now', ?)")
        params.append(f"-{days} days")

    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    params.append(limit)

    with get_conn() as conn:
        rows = conn.execute(
            f"SELECT * FROM deals {where} ORDER BY fit_score DESC, first_seen DESC LIMIT ?",
            params,
        ).fetchall()
    return [dict(r) for r in rows]


def get_top_deals(n: int = 10, since_hours: int = 24) -> list[dict]:
    """
    Return the top N deals found in the last `since_hours` hours,
    ranked by fit_score desc. These are the ones to contact today.
    """
    with get_conn() as conn:
        rows = conn.execute(
            """SELECT * FROM deals
               WHERE first_seen >= datetime('now', ?)
               AND fit_score IS NOT NULL
               ORDER BY fit_score DESC, points DESC
               LIMIT ?""",
            (f"-{since_hours} hours", n),
        ).fetchall()
    return [dict(r) for r in rows]


def get_stats() -> dict:
    """Summary stats for the dashboard."""
    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) FROM deals").fetchone()[0]
        by_source = conn.execute(
            "SELECT source, COUNT(*) as cnt FROM deals GROUP BY source ORDER BY cnt DESC"
        ).fetchall()
        by_industry = conn.execute(
            "SELECT industry, COUNT(*) as cnt FROM deals WHERE industry IS NOT NULL GROUP BY industry ORDER BY cnt DESC"
        ).fetchall()
        new_today = conn.execute(
            "SELECT COUNT(*) FROM deals WHERE first_seen >= date('now')"
        ).fetchone()[0]
        recent_runs = conn.execute(
            "SELECT * FROM scan_runs ORDER BY started_at DESC LIMIT 5"
        ).fetchall()
    return {
        "total": total,
        "new_today": new_today,
        "by_source": {r["source"]: r["cnt"] for r in by_source},
        "by_industry": {r["industry"]: r["cnt"] for r in by_industry},
        "recent_runs": [dict(r) for r in recent_runs],
    }


def get_scan_history() -> list[dict]:
    """Return all past scan runs."""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM scan_runs ORDER BY started_at DESC LIMIT 30"
        ).fetchall()
    return [dict(r) for r in rows]


# ── Deliberations ─────────────────────────────────────────────────────────────

def save_deliberation(question: str, consensus: str, agreement_level: str) -> int:
    """Persist an AI council deliberation result."""
    with get_conn() as conn:
        cursor = conn.execute(
            "INSERT INTO deliberations (question, consensus, agreement_level, created_at) VALUES (?, ?, ?, ?)",
            (question, consensus, agreement_level, _now()),
        )
        return cursor.lastrowid


# Initialize on import
init_db()
