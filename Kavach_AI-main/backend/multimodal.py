"""In-memory document (.pdf, .eml, .txt) extraction for KAVACH."""

from __future__ import annotations

import email
import io
import re
from email import policy
from typing import Any, Dict, List

try:
    from pypdf import PdfReader
except Exception:  # pragma: no cover
    PdfReader = None  # type: ignore[assignment]

MAX_DOCUMENT_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_PDF_PAGES = 20
_EMAIL_DOMAIN_RE = re.compile(r"@([A-Za-z0-9.-]+\.[A-Za-z]{2,})")


def _extract_domain(header_value: str) -> str:
    match = _EMAIL_DOMAIN_RE.search(header_value or "")
    return match.group(1).lower() if match else ""


def extract_email_bytes(raw_bytes: bytes, filename: str = "message.eml") -> Dict[str, Any]:
    """Parse an .eml file strictly in memory and detect header anomalies."""
    msg = email.message_from_bytes(raw_bytes, policy=policy.default)
    subject = str(msg.get("Subject") or "").strip()
    from_hdr = str(msg.get("From") or "").strip()
    reply_to_hdr = str(msg.get("Reply-To") or "").strip()

    warnings: List[str] = []
    from_dom = _extract_domain(from_hdr)
    reply_dom = _extract_domain(reply_to_hdr)
    if from_dom and reply_dom and from_dom != reply_dom:
        warnings.append(
            f"Reply-To domain '{reply_dom}' differs from From domain '{from_dom}' (possible spoofing)."
        )

    body_parts: List[str] = []
    if msg.is_multipart():
        for part in msg.walk():
            if part.get_content_type() == "text/plain" and not part.get_filename():
                try:
                    body_parts.append(part.get_content())
                except Exception:
                    pass
    else:
        try:
            body_parts.append(msg.get_content())
        except Exception:
            pass

    body = "\n".join(str(p).strip() for p in body_parts if str(p).strip()).strip()
    header_lines = []
    if subject:
        header_lines.append(f"Subject: {subject}")
    if from_hdr:
        header_lines.append(f"From: {from_hdr}")
    if reply_to_hdr:
        header_lines.append(f"Reply-To: {reply_to_hdr}")

    combined = "\n".join(header_lines + ([body] if body else [])).strip()
    return {
        "extracted_text": combined,
        "source_format": "eml",
        "filename": filename,
        "has_text": bool(combined),
        "metadata": {
            "subject": subject,
            "from": from_hdr,
            "reply_to": reply_to_hdr,
        },
        "warnings": warnings,
    }


def extract_pdf_bytes(raw_bytes: bytes, filename: str = "document.pdf") -> Dict[str, Any]:
    """Extract text from PDF bytes strictly in memory up to MAX_PDF_PAGES."""
    if PdfReader is None:
        raise RuntimeError("PDF parser (pypdf) is not installed.")
    try:
        reader = PdfReader(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError("Uploaded file is not a valid readable PDF.") from exc

    warnings: List[str] = []
    total_pages = len(reader.pages)
    if total_pages > MAX_PDF_PAGES:
        warnings.append(f"PDF has {total_pages} pages; only the first {MAX_PDF_PAGES} pages were extracted.")

    pages_text: List[str] = []
    for page in reader.pages[:MAX_PDF_PAGES]:
        txt = (page.extract_text() or "").strip()
        if txt:
            pages_text.append(txt)

    extracted = "\n\n".join(pages_text).strip()
    if not extracted:
        warnings.append("No selectable text found in PDF (it may be a scanned image PDF).")

    return {
        "extracted_text": extracted,
        "source_format": "pdf",
        "filename": filename,
        "has_text": bool(extracted),
        "metadata": {
            "page_count": total_pages,
            "pages_extracted": min(total_pages, MAX_PDF_PAGES),
        },
        "warnings": warnings,
    }


def extract_document_bytes(raw_bytes: bytes, filename: str = "document.txt") -> Dict[str, Any]:
    """Dispatch document extraction based on extension/content safely in memory."""
    if not raw_bytes:
        raise ValueError("Uploaded document is empty.")
    if len(raw_bytes) > MAX_DOCUMENT_BYTES:
        raise ValueError("Uploaded document exceeds the 5 MB limit.")

    lower_name = (filename or "").lower()
    if lower_name.endswith(".pdf") or raw_bytes[:5] == b"%PDF-":
        return extract_pdf_bytes(raw_bytes, filename=filename)
    if lower_name.endswith(".eml"):
        return extract_email_bytes(raw_bytes, filename=filename)
    if lower_name.endswith(".txt"):
        text = raw_bytes.decode("utf-8", errors="replace").strip()
        return {
            "extracted_text": text,
            "source_format": "txt",
            "filename": filename,
            "has_text": bool(text),
            "metadata": {"char_count": len(text)},
            "warnings": [] if text else ["Uploaded text file is empty."],
        }
    raise ValueError("Unsupported document format. Accepted types: .pdf, .eml, .txt.")
