"""Multilingual script detection and regional scam signal module for KAVACH.

Supports English, Hindi, Telugu, Tamil, Kannada, and Malayalam without
altering or replacing the original user-submitted message evidence.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Tuple

SUPPORTED_LANGUAGES = ("en", "hi", "te", "ta", "kn", "ml")

_SCRIPT_RANGES: List[Tuple[str, str, str, int, int]] = [
    ("hi", "Hindi", "Devanagari", 0x0900, 0x097F),
    ("te", "Telugu", "Telugu", 0x0C00, 0x0C7F),
    ("ta", "Tamil", "Tamil", 0x0B80, 0x0BFF),
    ("kn", "Kannada", "Kannada", 0x0C80, 0x0CFF),
    ("ml", "Malayalam", "Malayalam", 0x0D00, 0x0D7F),
]

# Tuple: (token, category, signal_type, confidence, description)
_REGIONAL_SCAM_KEYWORDS: Dict[str, List[Tuple[str, str, str, float, str]]] = {
    "hi": [
        ("खाता बंद", "Fear", "manipulation", 0.92, "Account closure threat in Hindi"),
        ("ब्लॉक", "Fear", "manipulation", 0.88, "Account block threat in Hindi"),
        ("सस्पेंड", "Fear", "manipulation", 0.88, "Account suspension threat in Hindi"),
        ("तुरंत", "Urgency", "manipulation", 0.86, "Immediate urgency marker in Hindi"),
        ("अभी", "Urgency", "manipulation", 0.75, "Urgency pressure ('right now') in Hindi"),
        ("लॉटरी", "Greed", "manipulation", 0.90, "Lottery reward bait in Hindi"),
        ("इनाम", "Greed", "manipulation", 0.85, "Prize/reward bait in Hindi"),
        ("गिरफ्तार", "Intimidation", "manipulation", 0.92, "Arrest threat / digital arrest intimidation in Hindi"),
        ("पुलिस", "False Authority", "manipulation", 0.82, "Police authority claim in Hindi"),
        ("केवाईसी", "Credential Request", "credential", 0.82, "KYC verification prompt in Hindi"),
        ("ओटीपी", "Credential Request", "credential", 0.95, "OTP credential request in Hindi"),
        ("पिन", "Credential Request", "credential", 0.92, "PIN credential request in Hindi"),
        ("पासवर्ड", "Credential Request", "credential", 0.94, "Password request in Hindi"),
        ("बिजली", "Fear", "manipulation", 0.78, "Electricity utility alert in Hindi"),
        ("भुगतान", "Payment Request", "payment", 0.82, "Payment demand in Hindi"),
    ],
    "te": [
        ("బ్లాక్", "Fear", "manipulation", 0.90, "Account block threat in Telugu"),
        ("నిలిపివేయబడుతుంది", "Fear", "manipulation", 0.92, "Service suspension threat in Telugu"),
        ("మూసివేయబడుతుంది", "Fear", "manipulation", 0.90, "Account closure threat in Telugu"),
        ("తక్షణమే", "Urgency", "manipulation", 0.88, "Immediate urgency marker in Telugu"),
        ("వెంటనే", "Urgency", "manipulation", 0.88, "Urgency pressure ('immediately') in Telugu"),
        ("లాటరీ", "Greed", "manipulation", 0.90, "Lottery reward bait in Telugu"),
        ("బహుమతి", "Greed", "manipulation", 0.85, "Prize reward bait in Telugu"),
        ("అరెస్ట్", "Intimidation", "manipulation", 0.92, "Arrest intimidation in Telugu"),
        ("పోలీస్", "False Authority", "manipulation", 0.82, "Police authority claim in Telugu"),
        ("కేవైసీ", "Credential Request", "credential", 0.84, "KYC verification prompt in Telugu"),
        ("ఓటీపీ", "Credential Request", "credential", 0.95, "OTP credential request in Telugu"),
        ("పిన్", "Credential Request", "credential", 0.92, "PIN credential request in Telugu"),
        ("విద్యుత్", "Fear", "manipulation", 0.78, "Electricity utility alert in Telugu"),
        ("చెల్లించండి", "Payment Request", "payment", 0.85, "Payment demand in Telugu"),
    ],
    "ta": [
        ("முடக்கப்படும்", "Fear", "manipulation", 0.92, "Account freeze/block threat in Tamil"),
        ("நிறுத்தப்படும்", "Fear", "manipulation", 0.90, "Service suspension threat in Tamil"),
        ("உடனடியாக", "Urgency", "manipulation", 0.88, "Immediate urgency marker in Tamil"),
        ("லொட்டரி", "Greed", "manipulation", 0.90, "Lottery reward bait in Tamil"),
        ("பரிசு", "Greed", "manipulation", 0.84, "Prize reward bait in Tamil"),
        ("கேஒய்சி", "Credential Request", "credential", 0.84, "KYC verification prompt in Tamil"),
        ("ஓடிபி", "Credential Request", "credential", 0.95, "OTP credential request in Tamil"),
        ("மின்சாரம்", "Fear", "manipulation", 0.78, "Electricity utility alert in Tamil"),
        ("செலுத்தவும்", "Payment Request", "payment", 0.84, "Payment demand in Tamil"),
    ],
    "kn": [
        ("ಬ್ಲಾಕ್", "Fear", "manipulation", 0.90, "Account block threat in Kannada"),
        ("ಸ್ಥಗಿತ", "Fear", "manipulation", 0.90, "Account suspension threat in Kannada"),
        ("ತಕ್ಷಣ", "Urgency", "manipulation", 0.88, "Immediate urgency marker in Kannada"),
        ("ಲಾಟರಿ", "Greed", "manipulation", 0.90, "Lottery reward bait in Kannada"),
        ("ಕೆವೈಸಿ", "Credential Request", "credential", 0.84, "KYC verification prompt in Kannada"),
        ("ಒಟಿಪಿ", "Credential Request", "credential", 0.95, "OTP credential request in Kannada"),
        ("ಪಾವತಿಸಿ", "Payment Request", "payment", 0.85, "Payment demand in Kannada"),
    ],
    "ml": [
        ("ബ്ലോക്ക്", "Fear", "manipulation", 0.90, "Account block threat in Malayalam"),
        ("റദ്ദാക്കും", "Fear", "manipulation", 0.90, "Account cancellation threat in Malayalam"),
        ("ഉടൻ", "Urgency", "manipulation", 0.86, "Immediate urgency marker in Malayalam"),
        ("ലോട്ടറി", "Greed", "manipulation", 0.90, "Lottery reward bait in Malayalam"),
        ("കെവൈസി", "Credential Request", "credential", 0.84, "KYC verification prompt in Malayalam"),
        ("ഒടിപി", "Credential Request", "credential", 0.95, "OTP credential request in Malayalam"),
        ("അടക്കുക", "Payment Request", "payment", 0.85, "Payment demand in Malayalam"),
    ],
}

_ROMANIZED_INDICATORS: List[Tuple[re.Pattern[str], str, str, float, str]] = [
    (re.compile(r"\bkhata\s*(?:band|block)\b", re.IGNORECASE), "Fear", "manipulation", 0.90, "Hindi transliterated account-block threat"),
    (re.compile(r"\bbijli\s*(?:bill|kat)\b", re.IGNORECASE), "Fear", "manipulation", 0.86, "Hindi transliterated electricity cutoff threat"),
    (re.compile(r"\bturant\b", re.IGNORECASE), "Urgency", "manipulation", 0.85, "Hindi transliterated urgency ('turant')"),
    (re.compile(r"\bjaldi\b", re.IGNORECASE), "Urgency", "manipulation", 0.82, "Hindi transliterated urgency ('jaldi')"),
    (re.compile(r"\bpaisa\s*(?:bhejo|transfer)\b", re.IGNORECASE), "Payment Request", "payment", 0.86, "Transliterated payment demand"),
    (re.compile(r"\bventane\b", re.IGNORECASE), "Urgency", "manipulation", 0.84, "Telugu transliterated urgency ('ventane')"),
    (re.compile(r"\budane\b", re.IGNORECASE), "Urgency", "manipulation", 0.84, "Tamil/Malayalam transliterated urgency ('udane')"),
]


def detect_language(text: str) -> Dict[str, Any]:
    """Detect primary script/language across English and 5 Indian regional scripts."""
    if not isinstance(text, str) or not text.strip():
        return {
            "code": "en",
            "name": "English",
            "script": "Latin",
            "confidence": 0.0,
            "mixed_script": False,
        }

    counts: Dict[str, int] = {code: 0 for code, *_ in _SCRIPT_RANGES}
    latin_count = 0

    for ch in text:
        cp = ord(ch)
        matched_indic = False
        for code, _, _, start, end in _SCRIPT_RANGES:
            if start <= cp <= end:
                counts[code] += 1
                matched_indic = True
                break
        if not matched_indic and (("a" <= ch <= "z") or ("A" <= ch <= "Z")):
            latin_count += 1

    total_alpha = latin_count + sum(counts.values())
    if total_alpha == 0:
        return {
            "code": "en",
            "name": "English",
            "script": "Latin",
            "confidence": 0.5,
            "mixed_script": False,
        }

    top_code = "en"
    top_name = "English"
    top_script = "Latin"
    top_count = latin_count

    for code, name, script, _, _ in _SCRIPT_RANGES:
        if counts[code] > top_count:
            top_code = code
            top_name = name
            top_script = script
            top_count = counts[code]

    active_scripts = sum(1 for v in counts.values() if v > 0) + (1 if latin_count > 2 else 0)
    confidence = round(top_count / total_alpha, 2)

    return {
        "code": top_code,
        "name": top_name,
        "script": top_script,
        "confidence": confidence,
        "mixed_script": active_scripts > 1,
    }


def analyze_regional_signals(text: str) -> Dict[str, Any]:
    """Detect regional-script and transliterated scam cues while preserving original text."""
    lang = detect_language(text)
    indicators: List[Dict[str, Any]] = []
    seen = set()

    if isinstance(text, str) and text.strip():
        for code, kw_list in _REGIONAL_SCAM_KEYWORDS.items():
            for token, category, signal_type, conf, desc in kw_list:
                if token in text and (token, category) not in seen:
                    seen.add((token, category))
                    indicators.append(
                        {
                            "token": token,
                            "language": code,
                            "category": category,
                            "signal_type": signal_type,
                            "confidence": conf,
                            "description": desc,
                        }
                    )
        for pattern, category, signal_type, conf, desc in _ROMANIZED_INDICATORS:
            match = pattern.search(text)
            if match:
                tok = match.group(0)
                if (tok.lower(), category) not in seen:
                    seen.add((tok.lower(), category))
                    indicators.append(
                        {
                            "token": tok,
                            "language": "romanized-indic",
                            "category": category,
                            "signal_type": signal_type,
                            "confidence": conf,
                            "description": desc,
                        }
                    )

    note = (
        None
        if lang["code"] == "en" and not indicators
        else (
            f"Detected {lang['name']} script ({lang['script']}). Original text preserved; "
            "regional scam indicators were evaluated alongside English rules."
        )
    )

    return {
        "language": lang,
        "regional_indicators": indicators,
        "uncertainty_note": note,
    }
