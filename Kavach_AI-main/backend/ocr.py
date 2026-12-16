"""In-memory screenshot OCR and QR code extraction for KAVACH.

Processes uploaded image bytes entirely in memory without storing screenshots
on disk or exposing uploaded files publicly. Includes decompression-bomb guards,
format verification, RapidOCR text extraction, and OpenCV QR decoding.
"""

from __future__ import annotations

import io
from typing import Any, Dict, List, Optional

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

try:
    import cv2
except Exception:  # pragma: no cover
    cv2 = None  # type: ignore[assignment]

try:
    from rapidocr_onnxruntime import RapidOCR
except Exception:  # pragma: no cover - optional runtime guard
    RapidOCR = None  # type: ignore[assignment]

# Prevent decompression-bomb attacks on oversized images
Image.MAX_IMAGE_PIXELS = 25_000_000

ALLOWED_CONTENT_TYPES = {
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "image/bmp",
    "image/tiff",
}

ALLOWED_PIL_FORMATS = {"PNG", "JPEG", "WEBP", "BMP", "TIFF"}

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

_OCR_ENGINE: Optional[Any] = None


def is_ocr_available() -> bool:
    """Return True if RapidOCR is importable."""
    return RapidOCR is not None


def _get_ocr_engine() -> Any:
    global _OCR_ENGINE
    if RapidOCR is None:
        raise RuntimeError("Local OCR engine (rapidocr-onnxruntime) is not installed.")
    if _OCR_ENGINE is None:
        _OCR_ENGINE = RapidOCR()
    return _OCR_ENGINE


def _classify_qr_payload(payload: str) -> Dict[str, Any]:
    lower = payload.strip().lower()
    if lower.startswith("upi://"):
        return {
            "payload": payload,
            "qr_type": "upi_payment",
            "warning": "QR code encodes a UPI payment URI. Never scan or approve unknown payment QR codes to receive money.",
        }
    if lower.startswith(("http://", "https://", "www.")):
        return {
            "payload": payload,
            "qr_type": "url",
            "warning": "QR code contains an embedded URL. Inspect safely without visiting automatically.",
        }
    return {
        "payload": payload,
        "qr_type": "text",
        "warning": None,
    }


def extract_qr_codes_from_array(img_array: np.ndarray) -> List[Dict[str, Any]]:
    """Safely decode QR code strings from an RGB numpy image array."""
    if cv2 is None:
        return []
    try:
        detector = cv2.QRCodeDetector()
        decoded_items: List[str] = []
        if hasattr(detector, "detectAndDecodeMulti"):
            ok, decoded_info, _, _ = detector.detectAndDecodeMulti(img_array)
            if ok and decoded_info:
                decoded_items.extend([str(s).strip() for s in decoded_info if str(s).strip()])
        if not decoded_items:
            single, _, _ = detector.detectAndDecode(img_array)
            if single and str(single).strip():
                decoded_items.append(str(single).strip())

        seen = set()
        results: List[Dict[str, Any]] = []
        for item in decoded_items:
            if item not in seen:
                seen.add(item)
                results.append(_classify_qr_payload(item))
        return results
    except Exception:
        return []


def extract_text_from_image_bytes(image_bytes: bytes, filename: str = "upload") -> Dict[str, Any]:
    """Extract readable text and QR payloads from image bytes completely in memory."""
    if not image_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise ValueError("Uploaded image exceeds the 10 MB maximum file size.")

    try:
        with Image.open(io.BytesIO(image_bytes)) as raw_img:
            img_format = (raw_img.format or "").upper()
            if img_format not in ALLOWED_PIL_FORMATS:
                raise ValueError(
                    f"Unsupported or unrecognized image format '{img_format or 'unknown'}'."
                )
            normalized = ImageOps.exif_transpose(raw_img).convert("RGB")
            img_array = np.array(normalized)
    except Image.DecompressionBombError as exc:
        raise ValueError("Uploaded image resolution exceeds safe processing limits.") from exc
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("Uploaded file is not a valid supported image.") from exc

    qr_codes = extract_qr_codes_from_array(img_array)

    engine = _get_ocr_engine()
    ocr_result, _ = engine(img_array)

    lines: List[str] = []
    confidences: List[float] = []
    if ocr_result:
        for item in ocr_result:
            if isinstance(item, (list, tuple)) and len(item) >= 3:
                text_line = str(item[1]).strip()
                if text_line:
                    lines.append(text_line)
                    try:
                        confidences.append(float(item[2]))
                    except (TypeError, ValueError):
                        pass

    extracted_text = "\n".join(lines).strip()
    if qr_codes:
        qr_lines = [f"[QR:{q['qr_type']}] {q['payload']}" for q in qr_codes]
        qr_block = "\n".join(qr_lines)
        extracted_text = f"{extracted_text}\n{qr_block}".strip() if extracted_text else qr_block

    avg_confidence = round(sum(confidences) / len(confidences), 4) if confidences else (1.0 if qr_codes else 0.0)

    return {
        "extracted_text": extracted_text,
        "line_count": len(lines) + len(qr_codes),
        "confidence": avg_confidence,
        "has_text": bool(extracted_text),
        "filename": filename,
        "qr_codes": qr_codes,
        "warning": (
            None
            if extracted_text
            else "No readable text or QR code was detected in this screenshot. You may type or edit text manually."
        ),
    }
