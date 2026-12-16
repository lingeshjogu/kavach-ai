"""Member 6: Response & Recovery Strategist Agent for KAVACH.

Synthesizes findings from Agents 1–4 into an actionable containment checklist,
forensic token highlights, official reporting channels, and a shareable safety
advisory tailored strictly to observed indicators without fabricating evidence.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional


def _safe_dict(value: Any) -> Dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _extract_list(container: Dict[str, Any], key: str) -> List[Any]:
    val = container.get(key)
    return val if isinstance(val, list) else []


def _detect_archetype(
    lower_msg: str,
    risk_level: str,
    is_routine_tx: bool,
    top_category: str,
    urls: List[str],
) -> str:
    if risk_level == "LOW RISK":
        if is_routine_tx:
            return "Routine Financial Notification"
        return "Benign Informational Notice"

    if risk_level == "INSUFFICIENT EVIDENCE":
        return "Unverified / Ambiguous Communication"

    if any(tok in lower_msg for tok in ("otp", "pin", "cvv", "password", "passcode")):
        return "Credential & OTP Harvest"
    if "kyc" in lower_msg or "kyc" in top_category:
        return "Bank KYC Impersonation"
    if any(tok in lower_msg for tok in ("electricity", "power", "meter")) or "electricity" in top_category:
        return "Utility Disconnection Extortion"
    if any(tok in lower_msg for tok in ("parcel", "courier", "delivery", "shipment")) or "parcel" in top_category:
        return "Parcel Redelivery Fee Scam"
    if any(tok in lower_msg for tok in ("lottery", "prize", "won", "jackpot")) or "lottery" in top_category:
        return "Advance-Fee / Prize Scam"
    if urls:
        return "Suspicious Link Phishing"
    if top_category:
        return top_category.title()
    return "Unverified Pressure Request"


def _build_forensic_highlights(
    msg_text: str,
    psych: Dict[str, Any],
    ver: Dict[str, Any],
) -> List[Dict[str, str]]:
    """Collect verbatim risk tokens from Agent 01, Agent 03, and critical keyword checks."""
    if not msg_text:
        return []

    highlights: List[Dict[str, str]] = []
    seen: set[tuple[str, str]] = set()

    def _add(token: str, category: str, source_agent: str, severity: str, reason: str) -> None:
        cleaned = token.strip()
        if not cleaned or cleaned.lower() not in msg_text.lower():
            return
        key = (cleaned.lower(), category)
        if key in seen:
            return
        seen.add(key)
        highlights.append(
            {
                "token": cleaned,
                "category": category,
                "source_agent": source_agent,
                "severity": severity,
                "reason": reason,
            }
        )

    for span in _extract_list(psych, "manipulation_spans"):
        if isinstance(span, dict) and span.get("text"):
            conf = float(span.get("confidence", 0.0) or 0.0)
            sev = "high" if conf >= 0.85 else "medium"
            _add(
                str(span["text"]),
                str(span.get("category", "Manipulation")),
                "Agent 01",
                sev,
                str(span.get("explanation", "Psychological pressure phrase detected.")),
            )

    indicators = _safe_dict(ver.get("indicators"))
    for url in _extract_list(indicators, "urls"):
        _add(
            str(url),
            "Unverified URL",
            "Agent 03",
            "high",
            "Embedded link should not be clicked; navigate via official app or typed domain.",
        )
    for phone in _extract_list(indicators, "phone_numbers"):
        _add(
            str(phone),
            "Contact Number",
            "Agent 03",
            "medium",
            "Unverified callback number; cross-check against official directories.",
        )
    for email in _extract_list(indicators, "email_addresses"):
        _add(
            str(email),
            "Email Indicator",
            "Agent 03",
            "medium",
            "Inspect sender domain carefully for free-webmail or lookalike spoofing.",
        )

    credential_matches = re.finditer(
        r"\b(?:otp|pin|cvv|password|passcode|anydesk|teamviewer|apk)\b",
        msg_text,
        re.IGNORECASE,
    )
    for m in credential_matches:
        tok = m.group(0)
        is_remote = tok.lower() in ("anydesk", "teamviewer", "apk")
        _add(
            tok,
            "Remote Access / Malware" if is_remote else "Sensitive Credential",
            "Agent 06",
            "high",
            (
                "Remote-access apps or sideloaded APKs can give attackers full device control."
                if is_remote
                else "Legitimate services never ask you to share secret codes or passwords."
            ),
        )

    return highlights


def generate_response_playbook(
    message: Optional[str],
    threat_assessment: Optional[Dict[str, Any]],
    psychology: Optional[Dict[str, Any]],
    intelligence: Optional[Dict[str, Any]],
    kill_chain: Optional[Dict[str, Any]],
    verification: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Build an evidence-grounded containment, verification, and reporting playbook.

    Args:
        message: Original analyzed message string.
        threat_assessment: Output from Agent 04 (assess_threat).
        psychology: Output from Agent 01 (analyze_message).
        intelligence: Output from Agent 02 (find_similar_scams).
        kill_chain: Output from Agent 02 (build_kill_chain).
        verification: Output from Agent 03 (verify_message).

    Returns:
        JSON-compatible dictionary with archetype, severity tier, containment checklist,
        reporting channels, forensic highlights, and shareable safety warning.
    """
    try:
        msg_text = message.strip() if isinstance(message, str) else ""
        lower_msg = msg_text.lower()

        threat = _safe_dict(threat_assessment)
        psych = _safe_dict(psychology)
        intel = _safe_dict(intelligence)
        kc = _safe_dict(kill_chain)
        ver = _safe_dict(verification)

        risk_level = str(threat.get("risk_level", "INSUFFICIENT EVIDENCE")).upper()
        is_routine_tx = bool(threat.get("is_routine_transaction", False))
        confidence = float(threat.get("confidence", 0.3) or 0.3)

        indicators = _safe_dict(ver.get("indicators"))
        urls = [str(u) for u in _extract_list(indicators, "urls") if str(u).strip()]
        phones = [str(p) for p in _extract_list(indicators, "phone_numbers") if str(p).strip()]
        emails = [str(e) for e in _extract_list(indicators, "email_addresses") if str(e).strip()]

        matches = _extract_list(intel, "matches")
        top_category = ""
        if matches and isinstance(matches[0], dict):
            top_category = str(matches[0].get("category", "")).lower()

        archetype = _detect_archetype(lower_msg, risk_level, is_routine_tx, top_category, urls)
        forensic_highlights = _build_forensic_highlights(msg_text, psych, ver)

        has_bank = bool(re.search(r"\b(?:bank|sbi|hdfc|icici|axis|kyc|upi|card|account)\b", lower_msg))
        has_utility = bool(re.search(r"\b(?:electricity|power|meter|bill)\b", lower_msg))
        has_parcel = bool(re.search(r"\b(?:parcel|courier|delivery|shipment)\b", lower_msg))
        has_remote = bool(re.search(r"\b(?:anydesk|teamviewer|apk|download)\b", lower_msg))
        has_creds = bool(re.search(r"\b(?:otp|pin|cvv|password|passcode)\b", lower_msg))

        checklist: List[Dict[str, str]] = []
        reporting_channels: List[Dict[str, str]] = []

        if risk_level == "HIGH RISK":
            severity_tier = "CRITICAL_RESPONSE"
            urgency_window = "Immediate Containment (0-5 min)"
            if urls:
                checklist.append(
                    {
                        "id": "chk-no-link",
                        "step": "Do not open the embedded link",
                        "priority": "immediate",
                        "detail": f"Avoid visiting {urls[0]} or entering login/card details on any page it loads.",
                    }
                )
            if has_creds:
                checklist.append(
                    {
                        "id": "chk-creds",
                        "step": "Lock down compromised credentials immediately",
                        "priority": "immediate",
                        "detail": "If you already shared an OTP, PIN, or password, call your bank to freeze channels and reset passwords at once.",
                    }
                )
            if has_remote:
                checklist.append(
                    {
                        "id": "chk-remote",
                        "step": "Remove unknown apps or remote-access tools",
                        "priority": "immediate",
                        "detail": "Disconnect internet briefly and uninstall AnyDesk, TeamViewer, or any sideloaded APK file.",
                    }
                )
            checklist.append(
                {
                    "id": "chk-verify-official",
                    "step": "Confirm status via official app or card helpline",
                    "priority": "verify",
                    "detail": "Open the official mobile app manually or dial the verified helpline printed on your card/statement.",
                }
            )
            checklist.append(
                {
                    "id": "chk-preserve",
                    "step": "Preserve evidence & block sender",
                    "priority": "report",
                    "detail": "Capture a screenshot with sender details, block the sender, and submit a spam/fraud report.",
                }
            )
            do_not_reply_guidance = (
                "Do not reply, call back unverified numbers, or negotiate with the sender. "
                "Block the contact after capturing evidence."
            )
            summary = (
                f"Critical containment playbook prepared for {archetype}: halt all engagement, "
                "secure credentials, and verify strictly through official channels."
            )
        elif risk_level == "MEDIUM RISK":
            severity_tier = "PRECAUTIONARY_VERIFY"
            urgency_window = "Verify Before Acting"
            checklist.append(
                {
                    "id": "chk-pause",
                    "step": "Pause before replying or sharing information",
                    "priority": "immediate",
                    "detail": "Suspected verification requests often escalate in follow-up messages; verify first.",
                }
            )
            checklist.append(
                {
                    "id": "chk-official-portal",
                    "step": "Check directly on the official portal or app",
                    "priority": "verify",
                    "detail": (
                        "Verify KYC or account status inside your official bank app."
                        if has_bank
                        else "Verify bill or delivery status on the official provider portal."
                    ),
                }
            )
            if phones or emails or urls:
                checklist.append(
                    {
                        "id": "chk-cross-check",
                        "step": "Cross-check extracted sender contacts",
                        "priority": "verify",
                        "detail": "Match any phone number, email, or domain against the organization's official website.",
                    }
                )
            checklist.append(
                {
                    "id": "chk-report-if-fake",
                    "step": "Report if official channel shows no notice",
                    "priority": "report",
                    "detail": "If your official account shows no pending action, mark the message as spam/phishing.",
                }
            )
            do_not_reply_guidance = (
                "Avoid replying directly until you independently confirm the request on an official portal."
            )
            summary = (
                f"Precautionary verification playbook prepared for {archetype}: confirm authenticity "
                "out-of-band before taking any requested action."
            )
        elif risk_level == "LOW RISK":
            severity_tier = "SAFE_MONITOR"
            urgency_window = "Standard Monitoring"
            checklist.append(
                {
                    "id": "chk-ack",
                    "step": "Confirm transaction matches your activity",
                    "priority": "monitor",
                    "detail": "If you recognize this routine alert, no containment action is required.",
                }
            )
            checklist.append(
                {
                    "id": "chk-unexpected",
                    "step": "Use official app if activity is unfamiliar",
                    "priority": "verify",
                    "detail": "If you did not authorize the transaction, open your official banking app or call card support immediately.",
                }
            )
            do_not_reply_guidance = (
                "Routine notifications are one-way alerts and never require replying with OTPs or PINs."
            )
            summary = (
                "Standard monitoring guidance prepared: no scam indicators detected, verify only if "
                "the underlying activity is unrecognized."
            )
        else:
            severity_tier = "HOLD_AND_VERIFY"
            urgency_window = "Hold Until Context Confirmed"
            checklist.append(
                {
                    "id": "chk-context",
                    "step": "Provide full message context if available",
                    "priority": "verify",
                    "detail": "Short greetings or fragmented alerts lack enough evidence for definitive classification.",
                }
            )
            checklist.append(
                {
                    "id": "chk-guard-info",
                    "step": "Keep personal and financial details private",
                    "priority": "monitor",
                    "detail": "Do not share sensitive information unless sender identity is independently verified.",
                }
            )
            do_not_reply_guidance = (
                "Treat unverified senders cautiously until complete context or official verification is available."
            )
            summary = (
                "Hold-and-verify guidance prepared: insufficient evidence to confirm threat or safety."
            )

        if risk_level in ("HIGH RISK", "MEDIUM RISK"):
            reporting_channels.append(
                {
                    "name": "National Cybercrime Helpline",
                    "channel": "Dial 1930 or visit cybercrime.gov.in",
                    "when_to_use": "If money was transferred, credentials were exposed, or a phishing attempt occurred.",
                }
            )
            reporting_channels.append(
                {
                    "name": "Chakshu (Sanchar Saathi)",
                    "channel": "sancharsaathi.gov.in/sfc",
                    "when_to_use": "Report suspected fraudulent SMS, WhatsApp messages, or impersonation calls.",
                }
            )
        if has_bank:
            reporting_channels.append(
                {
                    "name": "Official Bank Fraud Desk",
                    "channel": "Toll-free number on the back of your debit/credit card",
                    "when_to_use": "To freeze cards, block netbanking, or verify whether any KYC notice is real.",
                }
            )
        elif has_utility:
            reporting_channels.append(
                {
                    "name": "Official Electricity Provider Desk",
                    "channel": "Consumer portal or official municipal helpline",
                    "when_to_use": "Confirm real bill balance and report utility impersonation attempts.",
                }
            )
        elif has_parcel:
            reporting_channels.append(
                {
                    "name": "Merchant / Official Courier Support",
                    "channel": "Order history inside your shopping or courier app",
                    "when_to_use": "Verify tracking IDs without paying third-party redelivery links.",
                }
            )

        if not reporting_channels:
            reporting_channels.append(
                {
                    "name": "Official Service Provider App",
                    "channel": "Directly opened mobile app or bookmarked portal",
                    "when_to_use": "Whenever you want to double-check an alert or unexpected notice.",
                }
            )

        kc_detected = int(kc.get("detected_stage_count", 0) or 0)
        readiness_score = int(
            round(
                max(
                    35,
                    min(
                        99,
                        (confidence * 65)
                        + (15 if checklist else 0)
                        + (10 if reporting_channels else 0)
                        + (9 if forensic_highlights or is_routine_tx or kc_detected > 0 else 0),
                    ),
                )
            )
        )

        shareable_warning = (
            f"[KAVACH Safety Advisory] Classification: {risk_level} | Type: {archetype}. "
            f"{do_not_reply_guidance}"
        )

        return {
            "scam_archetype": archetype,
            "severity_tier": severity_tier,
            "urgency_window": urgency_window,
            "defense_readiness_score": readiness_score,
            "summary": summary,
            "containment_checklist": checklist,
            "reporting_channels": reporting_channels,
            "forensic_highlights": forensic_highlights,
            "do_not_reply_guidance": do_not_reply_guidance,
            "shareable_warning": shareable_warning,
        }
    except Exception as exc:
        return {
            "scam_archetype": "Unverified Communication",
            "severity_tier": "HOLD_AND_VERIFY",
            "urgency_window": "Verify Before Acting",
            "defense_readiness_score": 40,
            "summary": "Response playbook fell back to baseline safety guidance due to an internal error.",
            "containment_checklist": [
                {
                    "id": "chk-fallback",
                    "step": "Verify independently via official channels",
                    "priority": "verify",
                    "detail": "Do not click links or share credentials until confirmed officially.",
                }
            ],
            "reporting_channels": [
                {
                    "name": "National Cybercrime Portal",
                    "channel": "cybercrime.gov.in / 1930",
                    "when_to_use": "Report suspected cyber fraud or phishing attempts.",
                }
            ],
            "forensic_highlights": [],
            "do_not_reply_guidance": "Do not engage with unverified requests.",
            "shareable_warning": "[KAVACH Safety Advisory] Verify suspicious messages through official channels before acting.",
            "error": str(exc),
        }
