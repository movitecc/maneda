"""Document upload, indexing, listing, deletion."""
import os
import json
import uuid
from datetime import datetime
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from ..config import UPLOADS_DIR, INDEXES_DIR
from ..models import Document, DocumentStatus, Vendor, DocType
from ..ingestion.pdf_parser import extract_pages
from ..ingestion.chunker import chunk_document

router = APIRouter(prefix="/api/documents", tags=["documents"])

METADATA_FILE = UPLOADS_DIR / "metadata.json"


def _load_metadata() -> dict:
    if METADATA_FILE.exists():
        with open(METADATA_FILE) as f:
            return json.load(f)
    return {"documents": []}


def _save_metadata(data: dict):
    with open(METADATA_FILE, "w") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    vendor: str = Form("other"),
    tool: str = Form(""),
    version: str = Form(""),
    doc_type: str = Form("user_guide"),
    domain: str = Form(""),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are supported")

    doc_id = str(uuid.uuid4())
    file_path = UPLOADS_DIR / f"{doc_id}.pdf"

    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)

    doc = {
        "id": doc_id,
        "filename": file.filename,
        "vendor": vendor,
        "tool": tool or file.filename.split("_")[0],
        "version": version,
        "doc_type": doc_type,
        "domain": domain,
        "page_count": 0,
        "chunk_count": 0,
        "status": "uploaded",
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat(),
    }

    meta = _load_metadata()
    meta["documents"].append(doc)
    _save_metadata(meta)

    return {"document_id": doc_id, "status": "uploaded", "filename": file.filename}


@router.post("/{doc_id}/index")
async def index_document(doc_id: str):
    meta = _load_metadata()
    doc = next((d for d in meta["documents"] if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(404, "Document not found")

    pdf_path = UPLOADS_DIR / f"{doc_id}.pdf"
    if not pdf_path.exists():
        raise HTTPException(404, "PDF file not found")

    doc["status"] = "indexing"
    _save_metadata(meta)

    try:
        pages = extract_pages(str(pdf_path))
        doc["page_count"] = len(pages)

        chunks = chunk_document(
            pages=pages,
            doc_id=doc_id,
            vendor=doc["vendor"],
            tool=doc["tool"],
        )
        doc["chunk_count"] = len(chunks)

        # Save chunks to index
        index_file = INDEXES_DIR / f"{doc_id}.json"
        with open(index_file, "w") as f:
            json.dump(chunks, f, ensure_ascii=False)

        doc["status"] = "indexed"
        doc["updated_at"] = datetime.now().isoformat()
        _save_metadata(meta)

        return {"document_id": doc_id, "status": "indexed", "chunks": len(chunks), "pages": len(pages)}
    except Exception as e:
        doc["status"] = "error"
        doc["error"] = str(e)
        _save_metadata(meta)
        raise HTTPException(500, f"Indexing failed: {e}")


@router.get("/")
async def list_documents():
    meta = _load_metadata()
    return {"documents": meta["documents"]}


@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    meta = _load_metadata()
    doc = next((d for d in meta["documents"] if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(404, "Document not found")

    # Remove files
    pdf_path = UPLOADS_DIR / f"{doc_id}.pdf"
    index_file = INDEXES_DIR / f"{doc_id}.json"
    pdf_path.unlink(missing_ok=True)
    index_file.unlink(missing_ok=True)

    meta["documents"] = [d for d in meta["documents"] if d["id"] != doc_id]
    _save_metadata(meta)

    return {"status": "deleted", "document_id": doc_id}
