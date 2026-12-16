"""SQLite persistent investigation history store for KAVACH."""

from __future__ import annotations

import json
import os
import sqlite3
import threading
import uuid
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.security import redact_sensitive_tokens

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "data" / "kavach_history.db"
_DB_LOCK = threading.Lock()


def is_persistence_enabled() -> bool:
    """Return True unless KAVACH_PERSISTENCE is explicitly disabled."""
    raw = os.getenv("KAVACH_PERSISTENCE", "true").strip().lower()
    return raw not in ("0", "false", "no", "off")


def _get_db_path() -> Path:
    override = os.getenv("KAVACH_DB_PATH", "").strip()
    return Path(override) if override else DEFAULT_DB_PATH


def _connect():
    db_path = _get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return closing(conn)


def init_db() -> None:
    """Ensure the investigations table exists."""
    if not is_persistence_enabled():
        return
    with _DB_LOCK:
        with _connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS investigations (
                    id TEXT PRIMARY KEY,
                    created_at TEXT NOT NULL,
                    source_type TEXT NOT NULL,
                    message_preview TEXT NOT NULL,
                    risk_level TEXT NOT NULL,
                    confidence REAL NOT NULL,
                    scam_archetype TEXT,
                    result_json TEXT NOT NULL,
                    quiz_validation_json TEXT
                )
                """
            )
            conn.commit()


def save_investigation(
    result: Dict[str, Any],
    source_type: str = "text",
    record_id: Optional[str] = None,
    redact_pii: bool = True,
) -> Optional[Dict[str, Any]]:
    """Persist an investigation dossier safely with optional PII redaction."""
    if not is_persistence_enabled():
        return None
    init_db()

    rec_id = record_id or str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    raw_msg = str(result.get("original_message", ""))
    safe_preview = redact_sensitive_tokens(raw_msg) if redact_pii else raw_msg

    stored_payload = dict(result)
    if redact_pii:
        stored_payload["original_message"] = safe_preview

    threat = result.get("threat_assessment") or {}
    response_def = result.get("response_defense") or {}
    risk_level = str(threat.get("risk_level", "INSUFFICIENT EVIDENCE"))
    confidence = float(threat.get("confidence", 0.0) or 0.0)
    archetype = str(response_def.get("scam_archetype", ""))

    with _DB_LOCK:
        with _connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO investigations (
                    id, created_at, source_type, message_preview, risk_level,
                    confidence, scam_archetype, result_json, quiz_validation_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    rec_id,
                    created_at,
                    source_type,
                    safe_preview[:400],
                    risk_level,
                    confidence,
                    archetype,
                    json.dumps(stored_payload),
                    None,
                ),
            )
            conn.commit()

    return {
        "id": rec_id,
        "createdAt": created_at,
        "sourceType": source_type,
        "result": stored_payload,
        "activityFeed": [],
    }


def list_investigations(limit: int = 50) -> List[Dict[str, Any]]:
    """Fetch recent persisted investigations ordered newest-first."""
    if not is_persistence_enabled():
        return []
    init_db()
    safe_limit = max(1, min(200, int(limit)))
    with _DB_LOCK:
        with _connect() as conn:
            rows = conn.execute(
                """
                SELECT id, created_at, source_type, result_json, quiz_validation_json
                FROM investigations
                ORDER BY created_at DESC
                LIMIT ?
                """,
                (safe_limit,),
            ).fetchall()

    records: List[Dict[str, Any]] = []
    for row in rows:
        try:
            result_obj = json.loads(row["result_json"])
        except Exception:
            continue
        quiz_val = None
        if row["quiz_validation_json"]:
            try:
                quiz_val = json.loads(row["quiz_validation_json"])
            except Exception:
                quiz_val = None
        record: Dict[str, Any] = {
            "id": row["id"],
            "createdAt": row["created_at"],
            "sourceType": row["source_type"],
            "result": result_obj,
            "activityFeed": [],
        }
        if quiz_val is not None:
            record["quizValidation"] = quiz_val
        records.append(record)
    return records


def attach_quiz_validation(record_id: str, validation: Dict[str, Any]) -> bool:
    """Attach quiz validation result to an existing persisted investigation."""
    if not is_persistence_enabled():
        return False
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            cur = conn.execute(
                "UPDATE investigations SET quiz_validation_json = ? WHERE id = ?",
                (json.dumps(validation), record_id),
            )
            conn.commit()
            return cur.rowcount > 0


def delete_investigation(record_id: str) -> bool:
    """Delete one persisted investigation record by id."""
    if not is_persistence_enabled():
        return False
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            cur = conn.execute("DELETE FROM investigations WHERE id = ?", (record_id,))
            conn.commit()
            return cur.rowcount > 0


def clear_investigations() -> int:
    """Delete all persisted investigation records and return count removed."""
    if not is_persistence_enabled():
        return 0
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            cur = conn.execute("DELETE FROM investigations")
            conn.commit()
            return cur.rowcount
