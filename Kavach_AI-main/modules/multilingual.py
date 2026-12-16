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

_REGIONAL_SCAM_KEYWORDS: Dict[str, List[Tuple[str, str]]] = {
    "hi": [
        ("केवाईसी", "KYC verification keyword"),
        ("खाता बंद", "Account closure threat"),
        ("ब्लॉक", "Account block threat"),
        ("बिजली", "Electricity disconnection bait"),
        ("ओटीपी", "OTP credential keyword"),
        ("लॉटरी", "Lottery reward bait"),
        ("तुरंत", "Urgency marker"),
    ],
    "te": [
        ("కేవైసీ", "KYC verification keyword"),
        ("ఖాతా", "Bank account reference"),
        ("బ్లాక్", "Account block threat"),
        ("ఓటీపీ", "OTP credential keyword"),
        ("విద్యుత్", "Electricity disconnection bait"),
        ("తక్షణమే", "Urgency marker"),
        ("లాటరీ", "Lottery reward bait"),
    ],
    "ta": [
        ("கேஒய்சி", "KYC verification keyword"),
        ("வங்கி கணக்கு", "Bank account reference"),
        ("முடக்கப்படும்", "Account block threat"),
        ("ஓடிபி", "OTP credential keyword"),
        ("மின்சாரம்", "Electricity disconnection bait"),
        ("உடனடியாக", "Urgency marker"),
    ],
    "kn": [
        ("ಕೆವೈಸಿ", "KYC verification keyword"),
        ("ಖಾತೆ", "Bank account reference"),
        ("ಬ್ಲಾಕ್", "Account block threat"),
        ("ಒಟಿಪಿ", "OTP credential keyword"),
        ("ತಕ್ಷಣ", "Urgency marker"),
    ],
    "ml": [
        ("കെവൈസി", "KYC verification keyword"),
        ("അക്കൗണ്ട്", "Bank account reference"),
        ("ബ്ലോക്ക്", "Account block threat"),
        ("ഒടിപി", "OTP credential keyword"),
        ("ഉടൻ", "Urgency marker"),
    ],
}

_ROMANIZED_INDICATORS: List[Tuple[re.Pattern[str], str]] = [
    (re.compile(r"\bkhata\s*(?:band|block)\b", re.IGNORECASE), "Hindi transliterated account-block threat"),
    (re.compile(r"\bbijli\s*(?:bill|kat)\b", re.IGNORECASE), "Hindi transliterated electricity cutoff threat"),
    (re.compile(r"\bturant\b", re.IGNORECASE), "Hindi transliterated urgency ('turant')"),
    (re.compile(r"\bjaldi\b", re.IGNORECASE), "Hindi transliterated urgency ('jaldi')"),
    (re.compile(r"\bpaisa\s*(?:bhejo|transfer)\b", re.IGNORECASE), "Transliterated payment demand"),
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
    indicators: List[Dict[str, str]] = []

    if isinstance(text, str) and text.strip():
        for code, kw_list in _REGIONAL_SCAM_KEYWORDS.items():
            for token, desc in kw_list:
                if token in text:
                    indicators.append(
                        {"token": token, "language": code, "description": desc}
                    )
        for pattern, desc in _ROMANIZED_INDICATORS:
            match = pattern.search(text)
            if match:
                indicators.append(
                    {"token": match.group(0), "language": "romanized-indic", "description": desc}
                )

    note = (
        None
        if lang["code"] == "en" and not indicators
        else (
            f"Detected {lang['name']} script ({lang['script']}). Original text preserved; "
            "non-English phrasing may require human review where English rule coverage is partial."
        )
    )

    return {
        "language": lang,
        "regional_indicators": indicators,
        "uncertainty_note": note,
    }
