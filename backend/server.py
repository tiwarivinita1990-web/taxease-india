"""
TaxEase India — Tax Report Vault Backend (FastAPI + SQLite)
Runs on port 8001 with explicit CORS allowing localhost:4175, 127.0.0.1:4175,
and https://tiwarivinita1990-web.github.io.
"""

from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("TAXEASE_DB_PATH", str(BASE_DIR / "taxease_vault.db")))

ALLOWED_ORIGINS = [
    "http://localhost:4175",
    "http://127.0.0.1:4175",
    "https://tiwarivinita1990-web.github.io",
]


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tax_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                profile_name TEXT NOT NULL,
                tax_year TEXT NOT NULL DEFAULT '2026-27',
                recommended_regime TEXT NOT NULL,
                new_regime_tax INTEGER NOT NULL,
                old_regime_tax INTEGER NOT NULL,
                tax_savings INTEGER NOT NULL,
                gross_income INTEGER NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS customer_feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project TEXT NOT NULL,
                page_path TEXT NOT NULL DEFAULT '/',
                page_title TEXT NOT NULL DEFAULT '',
                author TEXT NOT NULL DEFAULT 'Guest User',
                category TEXT NOT NULL DEFAULT 'bug',
                sentiment TEXT NOT NULL DEFAULT 'improve',
                rating INTEGER NOT NULL DEFAULT 5,
                comment TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Open',
                upvotes INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


init_db()

app = FastAPI(
    title="TaxEase India Vault API",
    description="Local-first Tax Computation Vault for TY 2026-27 (Income-tax Act, 2025)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


class ReportCreate(BaseModel):
    profile_name: str = Field(..., min_length=1, max_length=160)
    tax_year: str = Field(default="2026-27", max_length=24)
    recommended_regime: str = Field(..., pattern="^(new|old)$")
    new_regime_tax: int = Field(..., ge=0)
    old_regime_tax: int = Field(..., ge=0)
    tax_savings: int = Field(..., ge=0)
    gross_income: int = Field(..., ge=0)
    notes: str = Field(default="", max_length=2000)
    payload: Dict[str, Any]


class ReportSummary(BaseModel):
    id: int
    profile_name: str
    tax_year: str
    recommended_regime: str
    new_regime_tax: int
    old_regime_tax: int
    tax_savings: int
    gross_income: int
    notes: str
    created_at: str
    payload: Dict[str, Any]


@app.get("/health")
def health_check() -> Dict[str, Any]:
    with get_conn() as conn:
        count = conn.execute("SELECT COUNT(*) FROM tax_reports").fetchone()[0]
    return {
        "status": "ok",
        "service": "taxease-india-vault",
        "tax_year": "2026-27",
        "storage": "sqlite",
        "saved_reports": count,
    }


@app.get("/api/reports", response_model=List[ReportSummary])
def list_reports() -> List[Dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, profile_name, tax_year, recommended_regime,
                   new_regime_tax, old_regime_tax, tax_savings,
                   gross_income, notes, payload_json, created_at
            FROM tax_reports
            ORDER BY id DESC
            LIMIT 100
            """
        ).fetchall()

    results: List[Dict[str, Any]] = []
    for r in rows:
        results.append(
            {
                "id": r["id"],
                "profile_name": r["profile_name"],
                "tax_year": r["tax_year"],
                "recommended_regime": r["recommended_regime"],
                "new_regime_tax": r["new_regime_tax"],
                "old_regime_tax": r["old_regime_tax"],
                "tax_savings": r["tax_savings"],
                "gross_income": r["gross_income"],
                "notes": r["notes"],
                "created_at": r["created_at"],
                "payload": json.loads(r["payload_json"]),
            }
        )
    return results


@app.post("/api/reports", response_model=ReportSummary, status_code=201)
def create_report(body: ReportCreate) -> Dict[str, Any]:
    created_at = datetime.now(timezone.utc).isoformat()
    payload_json = json.dumps(body.payload, ensure_ascii=False)

    with get_conn() as conn:
        cursor = conn.execute(
            """
            INSERT INTO tax_reports (
                profile_name, tax_year, recommended_regime,
                new_regime_tax, old_regime_tax, tax_savings,
                gross_income, notes, payload_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                body.profile_name.strip(),
                body.tax_year.strip(),
                body.recommended_regime,
                body.new_regime_tax,
                body.old_regime_tax,
                body.tax_savings,
                body.gross_income,
                body.notes.strip(),
                payload_json,
                created_at,
            ),
        )
        conn.commit()
        report_id = cursor.lastrowid

    return {
        "id": report_id,
        "profile_name": body.profile_name.strip(),
        "tax_year": body.tax_year.strip(),
        "recommended_regime": body.recommended_regime,
        "new_regime_tax": body.new_regime_tax,
        "old_regime_tax": body.old_regime_tax,
        "tax_savings": body.tax_savings,
        "gross_income": body.gross_income,
        "notes": body.notes.strip(),
        "created_at": created_at,
        "payload": body.payload,
    }


@app.get("/api/reports/{report_id}", response_model=ReportSummary)
def get_report(report_id: int) -> Dict[str, Any]:
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT id, profile_name, tax_year, recommended_regime,
                   new_regime_tax, old_regime_tax, tax_savings,
                   gross_income, notes, payload_json, created_at
            FROM tax_reports
            WHERE id = ?
            """,
            (report_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Tax report not found")

    return {
        "id": row["id"],
        "profile_name": row["profile_name"],
        "tax_year": row["tax_year"],
        "recommended_regime": row["recommended_regime"],
        "new_regime_tax": row["new_regime_tax"],
        "old_regime_tax": row["old_regime_tax"],
        "tax_savings": row["tax_savings"],
        "gross_income": row["gross_income"],
        "notes": row["notes"],
        "created_at": row["created_at"],
        "payload": json.loads(row["payload_json"]),
    }


@app.delete("/api/reports/{report_id}")
def delete_report(report_id: int) -> Dict[str, Any]:
    with get_conn() as conn:
        cursor = conn.execute("DELETE FROM tax_reports WHERE id = ?", (report_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Tax report not found")
    return {"deleted": True, "id": report_id}


class FeedbackCreate(BaseModel):
    project: str = Field(default="taxease-india", max_length=64)
    pagePath: str = Field(default="/", max_length=240)
    pageTitle: str = Field(default="", max_length=200)
    author: str = Field(default="Guest User", max_length=80)
    category: str = Field(default="bug", max_length=32)
    sentiment: str = Field(default="improve", max_length=24)
    rating: int = Field(default=5, ge=1, le=5)
    comment: str = Field(..., min_length=1, max_length=2000)


@app.get("/api/feedback")
def list_feedback(project: str = "taxease-india", limit: int = 50) -> Dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, project, page_path AS pagePath, page_title AS pageTitle,
                   author, category, sentiment, rating, comment, status, upvotes,
                   created_at AS createdAt
            FROM customer_feedback WHERE project = ? ORDER BY id DESC LIMIT ?
            """,
            (project, max(1, min(100, int(limit)))),
        ).fetchall()
    return {"ok": True, "items": [dict(r) for r in rows]}


@app.post("/api/feedback")
def create_feedback(body: FeedbackCreate) -> Dict[str, Any]:
    created_at = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO customer_feedback
                (project, page_path, page_title, author, category, sentiment, rating, comment, status, upvotes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Open', 0, ?)
            """,
            (
                body.project.strip() or "taxease-india",
                body.pagePath.strip() or "/",
                body.pageTitle.strip(),
                body.author.strip() or "Guest User",
                body.category.strip() or "bug",
                body.sentiment.strip() or "improve",
                body.rating,
                body.comment.strip(),
                created_at,
            ),
        )
        conn.commit()
        row = conn.execute(
            """
            SELECT id, project, page_path AS pagePath, page_title AS pageTitle,
                   author, category, sentiment, rating, comment, status, upvotes,
                   created_at AS createdAt
            FROM customer_feedback WHERE id = ?
            """,
            (cur.lastrowid,),
        ).fetchone()
    return {"ok": True, "item": dict(row)}


@app.post("/api/feedback/{item_id}/upvote")
def upvote_feedback(item_id: int) -> Dict[str, Any]:
    with get_conn() as conn:
        cur = conn.execute("UPDATE customer_feedback SET upvotes = upvotes + 1 WHERE id = ?", (item_id,))
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Feedback item not found")
        row = conn.execute(
            """
            SELECT id, project, page_path AS pagePath, page_title AS pageTitle,
                   author, category, sentiment, rating, comment, status, upvotes,
                   created_at AS createdAt
            FROM customer_feedback WHERE id = ?
            """,
            (item_id,),
        ).fetchone()
    return {"ok": True, "item": dict(row)}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("server:app", host="127.0.0.1", port=8001, reload=False)

