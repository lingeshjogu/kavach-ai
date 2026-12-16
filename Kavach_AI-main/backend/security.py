"""Security, rate limiting, input validation, and PII redaction utilities for KAVACH."""

from __future__ import annotations

import os
import re
import threading
import time
from collections import deque
from typing import Deque, Dict, Tuple

MAX_MESSAGE_LENGTH = 15000

_CARD_NUMBER_RE = re.compile(r"\b(?:\d[ -]*?){13,19}\b")
_AADHAAR_RE = re.compile(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b")
_SECRET_CODE_RE = re.compile(
    r"(\b(?:otp|pin|cvv|cvc|passcode|password)\b\s*(?:is|:|=|-)?\s*)([A-Za-z0-9]{3,12})",
    re.IGNORECASE,
)


def redact_sensitive_tokens(text: str) -> str:
    """Mask sensitive secrets (OTPs, PINs, CVVs, card numbers, Aadhaar numbers) in text."""
    if not isinstance(text, str) or not text:
        return ""

    redacted = _SECRET_CODE_RE.sub(r"\1[REDACTED]", text)
    redacted = _CARD_NUMBER_RE.sub("[REDACTED-CARD]", redacted)
    redacted = _AADHAAR_RE.sub("[REDACTED-ID]", redacted)
    return redacted


def validate_message_input(message: str) -> Tuple[bool, str]:
    """Validate submitted message text length and non-emptiness."""
    if not isinstance(message, str) or not message.strip():
        return False, "Please provide a non-empty message to investigate."
    if len(message) > MAX_MESSAGE_LENGTH:
        return (
            False,
            f"Message exceeds maximum allowed length of {MAX_MESSAGE_LENGTH:,} characters.",
        )
    return True, ""


class SlidingWindowRateLimiter:
    """Thread-safe in-memory per-client sliding-window rate limiter."""

    def __init__(self, requests_per_minute: int = 120) -> None:
        self.requests_per_minute = max(1, requests_per_minute)
        self._buckets: Dict[str, Deque[float]] = {}
        self._lock = threading.Lock()

    def allow(self, client_key: str) -> Tuple[bool, int]:
        """Return (allowed, retry_after_seconds) for a client identifier."""
        now = time.monotonic()
        cutoff = now - 60.0
        with self._lock:
            bucket = self._buckets.setdefault(client_key, deque())
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.requests_per_minute:
                retry_after = max(1, int(60.0 - (now - bucket[0])) + 1)
                return False, retry_after
            bucket.append(now)
            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


def get_rate_limiter_rpm() -> int:
    raw = os.getenv("KAVACH_RATE_LIMIT_RPM", "120").strip()
    try:
        return max(10, int(raw))
    except ValueError:
        return 120
