"""Section-aware document chunker with EDA command detection."""
import re
import uuid
from typing import List, Dict

# EDA command patterns
CMD_PATTERNS = [
    re.compile(r'\b(report_\w+|set_\w+|get_\w+|create_\w+|remove_\w+)\b'),
    re.compile(r'\b(dbGet|dbSet|gui_\w+|verify_\w+|check_\w+)\b'),
    re.compile(r'\b(read_\w+|write_\w+|source|load)\b'),
]
SECTION_RE = re.compile(r'^(?:Chapter\s+\d+|(?:\d+\.)+\d*)\s+', re.MULTILINE)
HEADER_RE = re.compile(r'^([A-Z][A-Za-z ]{2,60})$', re.MULTILINE)

MAX_TOKENS = 500
OVERLAP_TOKENS = 100


def _detect_command(text: str) -> str | None:
    for pat in CMD_PATTERNS:
        m = pat.search(text)
        if m:
            return m.group(1)
    return None


def _detect_chunk_type(text: str, command: str | None) -> str:
    if command:
        return "command_ref"
    if re.search(r'\b(example|usage|syntax)\b', text, re.I):
        return "tutorial"
    if re.search(r'\b(option|argument|flag)\b', text, re.I):
        return "reference"
    return "general"


def _tokenize(text: str) -> list[str]:
    return text.split()


def chunk_document(
    pages: list[dict],
    doc_id: str,
    vendor: str,
    tool: str,
) -> list[dict]:
    """Split pages into chunks with metadata."""
    chunks: list[dict] = []
    current_text = ""
    current_pages: list[int] = []
    current_section = ""

    for page_data in pages:
        page_num = page_data["page"]
        text = page_data["text"]

        # Detect section headers
        for line in text.split("\n"):
            line_s = line.strip()
            if SECTION_RE.match(line_s):
                current_section = line_s
            elif HEADER_RE.match(line_s) and len(line_s) < 80:
                current_section = line_s

        current_text += "\n" + text
        current_pages.append(page_num)

        tokens = _tokenize(current_text)
        while len(tokens) >= MAX_TOKENS:
            chunk_text = " ".join(tokens[:MAX_TOKENS])
            command = _detect_command(chunk_text)
            chunks.append({
                "id": str(uuid.uuid4()),
                "document_id": doc_id,
                "vendor": vendor,
                "tool": tool,
                "page_start": current_pages[0] if current_pages else page_num,
                "page_end": page_num,
                "section": current_section,
                "command": command,
                "chunk_type": _detect_chunk_type(chunk_text, command),
                "text": chunk_text,
            })
            tokens = tokens[MAX_TOKENS - OVERLAP_TOKENS:]
            current_text = " ".join(tokens)

    # Final chunk
    if current_text.strip():
        command = _detect_command(current_text)
        chunks.append({
            "id": str(uuid.uuid4()),
            "document_id": doc_id,
            "vendor": vendor,
            "tool": tool,
            "page_start": current_pages[0] if current_pages else 0,
            "page_end": current_pages[-1] if current_pages else 0,
            "section": current_section,
            "command": command,
            "chunk_type": _detect_chunk_type(current_text, command),
            "text": current_text.strip(),
        })

    return chunks
