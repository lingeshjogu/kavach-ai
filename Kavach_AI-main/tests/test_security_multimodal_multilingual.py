"""Tests for security, PII redaction, SQLite history, multimodal extraction, timing, and multilingual support."""

from __future__ import annotations

import os
import sys
import tempfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.multimodal import extract_document_bytes
from backend.security import (
    MAX_MESSAGE_LENGTH,
    SlidingWindowRateLimiter,
    redact_sensitive_tokens,
    validate_message_input,
)
from backend.storage import (
    attach_quiz_validation,
    clear_investigations,
    delete_investigation,
    list_investigations,
    save_investigation,
)
from modules.integration import run_full_analysis
from modules.multilingual import analyze_regional_signals, detect_language


def test_security_redaction_and_rate_limiter() -> None:
    raw = "Share OTP 847291 and card 4532 1122 3344 5566 or Aadhaar 1234 5678 9012 now."
    redacted = redact_sensitive_tokens(raw)
    assert "847291" not in redacted
    assert "4532" not in redacted
    assert "9012" not in redacted
    assert "[REDACTED]" in redacted
    assert "[REDACTED-CARD]" in redacted
    assert "[REDACTED-ID]" in redacted

    ok, _ = validate_message_input("Hello")
    assert ok is True
    bad_empty, _ = validate_message_input("   ")
    assert bad_empty is False
    bad_len, _ = validate_message_input("A" * (MAX_MESSAGE_LENGTH + 1))
    assert bad_len is False

    limiter = SlidingWindowRateLimiter(requests_per_minute=2)
    assert limiter.allow("client-1")[0] is True
    assert limiter.allow("client-1")[0] is True
    allowed, retry = limiter.allow("client-1")
    assert allowed is False
    assert retry >= 1


def test_sqlite_persistence_lifecycle() -> None:
    with tempfile.TemporaryDirectory() as tmpdir:
        db_file = Path(tmpdir) / "test_history.db"
        prev_db = os.environ.get("KAVACH_DB_PATH")
        prev_pers = os.environ.get("KAVACH_PERSISTENCE")
        os.environ["KAVACH_DB_PATH"] = str(db_file)
        os.environ["KAVACH_PERSISTENCE"] = "true"
        try:
            res = run_full_analysis("Your bank account will be blocked. Share OTP 994411 immediately.")
            saved = save_investigation(res, source_type="text", redact_pii=True)
            assert saved is not None
            rec_id = saved["id"]

            items = list_investigations()
            assert len(items) == 1
            assert items[0]["id"] == rec_id
            assert "994411" not in items[0]["result"]["original_message"]

            assert attach_quiz_validation(rec_id, {"is_correct": True, "score": 1}) is True
            items_after_quiz = list_investigations()
            assert items_after_quiz[0]["quizValidation"]["is_correct"] is True

            assert delete_investigation(rec_id) is True
            assert list_investigations() == []

            save_investigation(res, source_type="text")
            assert clear_investigations() >= 1
            assert list_investigations() == []
        finally:
            if prev_db is None:
                os.environ.pop("KAVACH_DB_PATH", None)
            else:
                os.environ["KAVACH_DB_PATH"] = prev_db
            if prev_pers is None:
                os.environ.pop("KAVACH_PERSISTENCE", None)
            else:
                os.environ["KAVACH_PERSISTENCE"] = prev_pers


def test_multilingual_detection_and_regional_cues() -> None:
    assert detect_language("Your bank account is debited Rs 500")["code"] == "en"
    hi = analyze_regional_signals("आपका बैंक खाता बंद हो जाएगा, तुरंत केवाईसी और ओटीपी भेजें")
    assert hi["language"]["code"] == "hi"
    assert len(hi["regional_indicators"]) >= 2

    te = analyze_regional_signals("మీ బ్యాంకు ఖాతా బ్లాక్ అవుతుంది, ఓటీపీ పంపండి")
    assert te["language"]["code"] == "te"
    assert len(te["regional_indicators"]) >= 2

    assert detect_language("உங்கள் வங்கி கணக்கு முடக்கப்படும்")["code"] == "ta"
    assert detect_language("ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆ ಬ್ಲಾಕ್ ಆಗುತ್ತದೆ")["code"] == "kn"
    assert detect_language("നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ട് ബ്ലോക്ക് ആകും")["code"] == "ml"

    # End-to-end regional scam detection must return HIGH RISK (not INSUFFICIENT EVIDENCE)
    te_full = run_full_analysis("మీ బ్యాంకు ఖాతా బ్లాక్ అవుతుంది, వెంటనే ఓటీపీ పంపండి")
    assert te_full["threat_assessment"]["risk_level"] == "HIGH RISK"
    assert len(te_full["psychology"]["manipulation_spans"]) >= 2

    hi_full = run_full_analysis("आपका बैंक खाता बंद हो जाएगा, तुरंत केवाईसी और ओटीपी भेजें")
    assert hi_full["threat_assessment"]["risk_level"] == "HIGH RISK"

    # End-to-end UPI URI & EML Reply-To mismatch verification
    upi_full = run_full_analysis("Approve upi://pay?pa=refund@okicici&am=2500 immediately to claim cashback.")
    assert upi_full["verification"]["overall_status"] == "VERIFIED_SUSPICIOUS"
    assert upi_full["threat_assessment"]["risk_level"] in ("HIGH RISK", "MEDIUM RISK")

    eml_full = run_full_analysis(
        "Subject: Urgent\nFrom: support@hdfcbank.com\nReply-To: hacker@gmail.com\nVerify now."
    )
    assert eml_full["verification"]["overall_status"] == "VERIFIED_SUSPICIOUS"


def test_multimodal_document_and_supervisor_timing() -> None:
    eml_bytes = (
        b"From: alerts@sbi-official.com\r\n"
        b"Reply-To: scammer@gmail.com\r\n"
        b"Subject: Account Hold\r\n\r\n"
        b"Verify immediately."
    )
    eml_out = extract_document_bytes(eml_bytes, filename="alert.eml")
    assert eml_out["source_format"] == "eml"
    assert eml_out["has_text"] is True
    assert any("Reply-To" in w for w in eml_out["warnings"])

    txt_out = extract_document_bytes(b"Test scam message", filename="msg.txt")
    assert txt_out["source_format"] == "txt"
    assert txt_out["extracted_text"] == "Test scam message"

    analysis = run_full_analysis("Your bank account will be blocked today. Verify your KYC immediately.")
    assert "language_context" in analysis
    assert isinstance(analysis["agent_status"]["psychology"].get("duration_ms"), float)
    assert isinstance(analysis["agent_status"]["response_defense"].get("duration_ms"), float)


if __name__ == "__main__":
    test_security_redaction_and_rate_limiter()
    test_sqlite_persistence_lifecycle()
    test_multilingual_detection_and_regional_cues()
    test_multimodal_document_and_supervisor_timing()
    print("ALL SECURITY, MULTIMODAL, PERSISTENCE & MULTILINGUAL TESTS PASSED.")
