"""Hybrid search: BM25 + lexical vector + optional dense embeddings."""
import logging
from typing import List, Dict, Optional
from .keyword_search import BM25Search
from .vector_search import VectorSearch
from .dense_search import DenseSearchUnavailable, DenseVectorSearch
from .rerank import rerank_results

logger = logging.getLogger(__name__)


def hybrid_search(
    query: str,
    chunks: list[dict],
    scope_filter: Optional[str] = None,
    top_k: int = 8,
    rerank: bool = True,
) -> list[dict]:
    """Run command-friendly lexical recall plus semantic recall, then rerank."""
    # Filter by scope if needed
    if scope_filter:
        chunks = [c for c in chunks if c.get("vendor", "").lower() == scope_filter.lower()]

    if not chunks:
        return []

    bm25 = BM25Search()
    bm25.index(chunks)
    bm25_results = bm25.search(query, top_k=top_k * 2)

    vec = VectorSearch()
    vec.index(chunks)
    vec_results = vec.search(query, top_k=top_k * 2)

    dense_results: list[dict] = []
    try:
        dense = DenseVectorSearch()
        dense.index(chunks)
        dense_results = dense.search(query, top_k=top_k * 2)
    except DenseSearchUnavailable as exc:
        logger.info("Dense semantic search unavailable, using lexical vector fallback: %s", exc)

    # RRF merge (k=60)
    rrf_k = 60
    scores: dict[str, float] = {}
    chunk_map: dict[str, dict] = {}

    for rank, r in enumerate(bm25_results):
        cid = r["chunk_id"]
        scores[cid] = scores.get(cid, 0) + 1.0 / (rrf_k + rank + 1)
        chunk_map[cid] = r["chunk"]

    for rank, r in enumerate(vec_results):
        cid = r["chunk_id"]
        scores[cid] = scores.get(cid, 0) + 1.0 / (rrf_k + rank + 1)
        chunk_map[cid] = r["chunk"]

    for rank, r in enumerate(dense_results):
        cid = r["chunk_id"]
        # Dense semantic matches are more useful for natural-language questions,
        # but BM25 remains critical for exact command names.
        scores[cid] = scores.get(cid, 0) + 1.25 / (rrf_k + rank + 1)
        chunk_map[cid] = r["chunk"]

    candidate_k = max(top_k * 3, top_k)
    ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)[:candidate_k]
    results = []
    for cid, score in ranked:
        results.append({
            "chunk_id": cid,
            "score": score,
            "chunk": chunk_map[cid],
        })
    if rerank:
        return rerank_results(query, results, top_k=top_k)
    return results[:top_k]
