"""Unit tests for Agent 06: Response & Recovery Strategist."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from agents.member6_response import generate_response_playbook
from modules.integration import run_full_analysis


def test_agent6_high_risk_playbook() -> None:
    msg = (
        "Your SBI account will be blocked today. Click http://bit.ly/sbi-kyc-fix "
        "and share your OTP immediately."
    )
    res = run_full_analysis(msg)
    playbook = res["response_defense"]
    json.dumps(playbook)

    assert playbook["severity_tier"] == "CRITICAL_RESPONSE"
    assert len(playbook["containment_checklist"]) >= 3
    assert any("1930" in ch["channel"] for ch in playbook["reporting_channels"])
    tokens = [h["token"] for h in playbook["forensic_highlights"]]
    assert any("bit.ly" in t for t in tokens)
    assert any("otp" in t.lower() for t in tokens)
    assert 35 <= playbook["defense_readiness_score"] <= 99


def test_agent6_medium_and_low_and_insufficient() -> None:
    med = run_full_analysis(
        "Your bank account needs KYC verification. Please contact customer support to confirm your details."
    )["response_defense"]
    assert med["severity_tier"] == "PRECAUTIONARY_VERIFY"

    low = run_full_analysis("Your bank transaction of Rs. 500 was successful.")["response_defense"]
    assert low["severity_tier"] == "SAFE_MONITOR"
    assert low["scam_archetype"] == "Routine Financial Notification"

    insuff = run_full_analysis("Hi everyone, this is Samuel")["response_defense"]
    assert insuff["severity_tier"] == "HOLD_AND_VERIFY"
    assert insuff["scam_archetype"] == "Unverified / Ambiguous Communication"


def test_agent6_handles_empty_gracefully() -> None:
    out = generate_response_playbook("", None, None, None, None, None)
    assert out["severity_tier"] == "HOLD_AND_VERIFY"
    assert len(out["containment_checklist"]) >= 1
    assert len(out["reporting_channels"]) >= 1


if __name__ == "__main__":
    test_agent6_high_risk_playbook()
    test_agent6_medium_and_low_and_insufficient()
    test_agent6_handles_empty_gracefully()
    print("ALL AGENT 06 TESTS PASSED SUCCESSFULLY.")
