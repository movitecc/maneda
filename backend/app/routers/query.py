"""Query endpoint with Normal and Deep Research modes."""
import json
from pathlib import Path
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from ..models import QueryRequest, QueryResponse, SourceReference, Vendor
from ..config import INDEXES_DIR, get_llm_settings
from ..retrieval.hybrid import hybrid_search
from ..llm.client import LLMClient
from ..llm.prompts import NORMAL_SYSTEM, DEEP_RESEARCH_SYSTEM

router = APIRouter(prefix="/api/query", tags=["query"])

SCOPE_VENDOR_MAP = {
    "all_tools": None,
    "synopsys": "synopsys",
    "cadence": "cadence",
    "siemens_mentor": "siemens_mentor",
}


def _load_all_chunks() -> list[dict]:
    chunks = []
    for f in INDEXES_DIR.glob("*.json"):
        with open(f) as fh:
            chunks.extend(json.load(fh))
    return chunks


def _build_context(results: list[dict], max_chunks: int = 5) -> tuple[str, list[dict]]:
    context_parts = []
    sources = []
    for i, r in enumerate(results[:max_chunks]):
        chunk = r["chunk"]
        context_parts.append(
            f"[Source {i+1}] {chunk.get('tool', 'Unknown')} - "
            f"Pages {chunk.get('page_start', '?')}-{chunk.get('page_end', '?')}\n"
            f"{chunk.get('text', '')}"
        )
        sources.append({
            "document_id": chunk.get("document_id", ""),
            "filename": chunk.get("tool", "Unknown"),
            "vendor": chunk.get("vendor", "other"),
            "tool": chunk.get("tool", ""),
            "pages": f"{chunk.get('page_start', '?')}-{chunk.get('page_end', '?')}",
            "section": chunk.get("section", ""),
            "score": r.get("score", 0),
        })
    return "\n\n---\n\n".join(context_parts), sources


def _deep_research_queries(query: str) -> list[str]:
    """Create local subqueries for multi-step retrieval without another LLM call."""
    variants = [query]
    lower = query.lower()
    intent_terms = [
        ("workflow", "step by step workflow commands options examples"),
        ("debug", "debug diagnose check report verify root cause"),
        ("timing", "timing constraint report_timing set_false_path clock path slack"),
        ("clock", "clock tree clock latency skew transition report_clock"),
        ("drc", "DRC physical verification rule violation Calibre"),
        ("lvs", "LVS layout schematic verification compare"),
    ]
    for trigger, expansion in intent_terms:
        if trigger in lower:
            variants.append(f"{query} {expansion}")
    if len(variants) == 1:
        variants.append(f"{query} command syntax options examples")
        variants.append(f"{query} workflow steps pitfalls")
    return variants[:4]


def _merge_ranked_results(result_sets: list[list[dict]], top_k: int) -> list[dict]:
    merged: dict[str, dict] = {}
    for result_set in result_sets:
        for result in result_set:
            cid = result["chunk_id"]
            current = merged.get(cid)
            if current is None or result.get("score", 0) > current.get("score", 0):
                merged[cid] = result
            else:
                current["score"] = current.get("score", 0) + result.get("score", 0) * 0.25
    return sorted(merged.values(), key=lambda item: item.get("score", 0), reverse=True)[:top_k]


@router.post("/")
async def query(req: QueryRequest):
    chunks = _load_all_chunks()
    if not chunks:
        return QueryResponse(
            answer="No documents indexed yet. Please upload and index EDA manuals first.",
            mode=req.mode,
            confidence="low",
        )

    scope_vendor = SCOPE_VENDOR_MAP.get(req.scope.value if hasattr(req.scope, 'value') else req.scope)

    # Search. Deep Research uses local query expansion and result merging to
    # approximate a multi-step retrieval flow while keeping the MVP simple.
    if req.mode.value == "deep_research":
        result_sets = [
            hybrid_search(q, chunks, scope_filter=scope_vendor, top_k=req.top_k)
            for q in _deep_research_queries(req.query)
        ]
        results = _merge_ranked_results(result_sets, top_k=req.top_k)
    else:
        results = hybrid_search(req.query, chunks, scope_filter=scope_vendor, top_k=req.top_k)
    if not results:
        scope_name = req.scope.value if hasattr(req.scope, 'value') else req.scope
        return QueryResponse(
            answer=f"No relevant content found in scope '{scope_name}'. Try a different scope or upload more documents.",
            mode=req.mode,
            confidence="low",
        )

    context, source_dicts = _build_context(results, max_chunks=min(req.top_k, 8))

    # LLM settings
    llm_cfg = get_llm_settings()
    client = LLMClient(
        endpoint=llm_cfg.get("endpoint", ""),
        api_key=llm_cfg.get("api_key", "EMPTY"),
        model=llm_cfg.get("model", "gpt-4o-mini"),
        max_tokens=llm_cfg.get("max_tokens", 2048),
        temperature=llm_cfg.get("temperature", 0.3),
    )

    system_prompt = DEEP_RESEARCH_SYSTEM if req.mode.value == "deep_research" else NORMAL_SYSTEM
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": f"Context from EDA manuals:\n\n{context}\n\nQuestion: {req.query}"},
    ]

    answer = client.chat(messages, stream=False)

    # Determine matched vendors/tools
    matched_vendors = list(set(s["vendor"] for s in source_dicts))
    matched_tools = list(set(s["tool"] for s in source_dicts if s["tool"]))

    sources = [
        SourceReference(
            document_id=s["document_id"],
            filename=s["filename"],
            vendor=Vendor(s["vendor"]) if s["vendor"] in [v.value for v in Vendor] else Vendor.OTHER,
            tool=s["tool"],
            pages=s["pages"],
            section=s["section"],
            score=s["score"],
        )
        for s in source_dicts
    ]

    return QueryResponse(
        answer=answer,
        mode=req.mode,
        confidence="high" if len(results) >= 3 else "medium" if results else "low",
        matched_vendors=[Vendor(v) if v in [e.value for e in Vendor] else Vendor.OTHER for v in matched_vendors],
        matched_tools=matched_tools,
        sources=sources,
    )
