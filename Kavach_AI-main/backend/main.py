"""FastAPI backend exposing the KAVACH six-agent pipeline, multimodal extraction, and persistence."""

from __future__ import annotations

import asyncio
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, AsyncGenerator, Dict, Optional

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.multimodal import MAX_DOCUMENT_BYTES, extract_document_bytes
from backend.ocr import (
    ALLOWED_CONTENT_TYPES,
    MAX_UPLOAD_BYTES,
    extract_text_from_image_bytes,
    is_ocr_available,
)
from backend.security import (
    SlidingWindowRateLimiter,
    get_rate_limiter_rpm,
    validate_message_input,
)
from backend.storage import (
    attach_quiz_validation,
    clear_investigations,
    delete_investigation,
    init_db,
    is_persistence_enabled,
    list_investigations,
    save_investigation,
)
from modules.integration import run_full_analysis, stream_full_analysis, validate_answer

APP_VERSION = "1.1.0"
_RATE_LIMITER = SlidingWindowRateLimiter(requests_per_minute=get_rate_limiter_rpm())


class AnalyzeRequest(BaseModel):
    message: str
    source_type: str = "text"
    save_to_history: bool = True
    redact_pii: bool = True


class QuizValidateRequest(BaseModel):
    quiz: Dict[str, Any]
    selected_answer: str
    record_id: Optional[str] = None


def _get_cors_origins() -> list[str]:
    raw = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def _enforce_rate_limit(request: Request) -> None:
    client_host = request.client.host if request.client else "local"
    allowed, retry_after = _RATE_LIMITER.allow(client_host)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Rate limit exceeded. Retry in {retry_after} seconds.",
            headers={"Retry-After": str(retry_after)},
        )


app = FastAPI(
    title="KAVACH Threat Intelligence API",
    version=APP_VERSION,
    description="Six-agent cyber threat investigation, multimodal verification, cognitive protection, and response defense API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _on_startup() -> None:
    init_db()


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    """Report real backend, agent pipeline, OCR, multimodal, and persistence readiness."""
    llm_configured = bool(
        os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or os.getenv("GROQ_API_KEY")
    )
    return {
        "status": "healthy",
        "service": "KAVACH Backend",
        "version": APP_VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "agents_available": True,
        "ocr_available": is_ocr_available(),
        "qr_supported": True,
        "document_supported": True,
        "multilingual_supported": True,
        "llm_configured": llm_configured,
        "persistent_history": is_persistence_enabled(),
        "streaming_supported": True,
        "agents": [
            {"id": "agent-01", "name": "Psychological Intelligence", "status": "ready"},
            {"id": "agent-02", "name": "Scam Intelligence", "status": "ready"},
            {"id": "agent-03", "name": "Evidence Verification", "status": "ready"},
            {"id": "agent-04", "name": "Threat Assessment", "status": "ready"},
            {"id": "agent-05", "name": "Cognitive Protection", "status": "ready"},
            {"id": "agent-06", "name": "Response & Recovery", "status": "ready"},
        ],
    }


@app.post("/api/analyze", dependencies=[Depends(_enforce_rate_limit)])
def analyze_endpoint(payload: AnalyzeRequest) -> Dict[str, Any]:
    """Run the complete six-agent KAVACH investigation pipeline."""
    message = payload.message if isinstance(payload.message, str) else ""
    valid, err = validate_message_input(message)
    if not valid:
        raise HTTPException(status_code=400, detail=err)

    result = run_full_analysis(message)
    if payload.save_to_history and is_persistence_enabled():
        saved = save_investigation(
            result,
            source_type=payload.source_type,
            redact_pii=payload.redact_pii,
        )
        if saved:
            result["record_id"] = saved["id"]
    return result


@app.post("/api/analyze/stream", dependencies=[Depends(_enforce_rate_limit)])
async def analyze_stream_endpoint(payload: AnalyzeRequest) -> StreamingResponse:
    """Stream real-time six-agent execution lifecycle events over Server-Sent Events (SSE)."""
    message = payload.message if isinstance(payload.message, str) else ""
    valid, err = validate_message_input(message)
    if not valid:
        raise HTTPException(status_code=400, detail=err)

    loop = asyncio.get_running_loop()
    queue: asyncio.Queue[Dict[str, Any] | None] = asyncio.Queue()

    def _emit_to_queue(event_payload: Dict[str, Any]) -> None:
        if (
            event_payload.get("event") == "pipeline_completed"
            and isinstance(event_payload.get("result"), dict)
            and payload.save_to_history
            and is_persistence_enabled()
        ):
            saved = save_investigation(
                event_payload["result"],
                source_type=payload.source_type,
                redact_pii=payload.redact_pii,
            )
            if saved:
                event_payload["result"]["record_id"] = saved["id"]
        loop.call_soon_threadsafe(queue.put_nowait, event_payload)

    async def _run_pipeline() -> None:
        try:
            await asyncio.to_thread(stream_full_analysis, message, _emit_to_queue)
        finally:
            loop.call_soon_threadsafe(queue.put_nowait, None)

    async def _event_stream() -> AsyncGenerator[str, None]:
        worker = asyncio.create_task(_run_pipeline())
        try:
            while True:
                item = await queue.get()
                if item is None:
                    break
                yield f"data: {json.dumps(item)}\n\n"
        finally:
            if not worker.done():
                worker.cancel()

    return StreamingResponse(
        _event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/ocr", dependencies=[Depends(_enforce_rate_limit)])
async def ocr_endpoint(file: UploadFile = File(...)) -> Dict[str, Any]:
    """Extract text and QR code payloads from an uploaded screenshot strictly in memory."""
    content_type = (file.content_type or "").lower()
    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported image format. Accepted types: PNG, JPG, JPEG, WEBP, BMP, TIFF.",
        )

    raw_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Uploaded screenshot exceeds the 10 MB limit.",
        )

    try:
        return extract_text_from_image_bytes(raw_bytes, filename=file.filename or "screenshot")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.post("/api/document/extract", dependencies=[Depends(_enforce_rate_limit)])
async def document_extract_endpoint(file: UploadFile = File(...)) -> Dict[str, Any]:
    """Extract text from uploaded .pdf, .eml, or .txt evidence strictly in memory."""
    raw_bytes = await file.read(MAX_DOCUMENT_BYTES + 1)
    if len(raw_bytes) > MAX_DOCUMENT_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Uploaded document exceeds the 5 MB limit.",
        )
    try:
        return extract_document_bytes(raw_bytes, filename=file.filename or "document.txt")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.post("/api/quiz/validate")
def quiz_validate_endpoint(payload: QuizValidateRequest) -> Dict[str, Any]:
    """Deterministically validate a user's Cognitive Protection quiz answer."""
    if not isinstance(payload.quiz, dict) or not payload.quiz.get("correct_answer"):
        raise HTTPException(
            status_code=400,
            detail="A valid quiz payload with 'correct_answer' is required.",
        )
    validation = validate_answer(payload.quiz, payload.selected_answer)
    if payload.record_id and is_persistence_enabled():
        attach_quiz_validation(payload.record_id, validation)
    return validation


@app.get("/api/history")
def get_history_endpoint(limit: int = 50) -> Dict[str, Any]:
    """List persisted investigation records."""
    return {
        "persistent_history": is_persistence_enabled(),
        "records": list_investigations(limit=limit),
    }


@app.delete("/api/history/{record_id}")
def delete_history_record_endpoint(record_id: str) -> Dict[str, Any]:
    """Delete a single persisted investigation record."""
    deleted = delete_investigation(record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Investigation record not found.")
    return {"deleted": True, "id": record_id}


@app.delete("/api/history")
def clear_history_endpoint() -> Dict[str, Any]:
    """Clear all persisted investigation records."""
    count = clear_investigations()
    return {"cleared": True, "deleted_count": count}


_DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if (
    os.getenv("KAVACH_SERVE_STATIC", "false").strip().lower() in ("1", "true", "yes")
    and _DIST_DIR.exists()
):
    _ASSETS_DIR = _DIST_DIR / "assets"
    if _ASSETS_DIR.exists():
        app.mount("/assets", StaticFiles(directory=str(_ASSETS_DIR)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = _DIST_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(_DIST_DIR / "index.html"))
