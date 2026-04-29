"""Lightweight reranking for EDA manual retrieval.

This is intentionally local and dependency-free. It improves ordering after
BM25/vector recall without requiring a cross-encoder service.
"""
import re
from collections import Counter


COMMAND_RE = re.compile(
    r"\b(report_\w+|set_\w+|get_\w+|create_\w+|remove_\w+|check_\w+|verify_\w+|read_\w+|write_\w+|dbGet|dbSet)\b",
    re.I,
)


def _tokenize(text: str) -> list[str]:
    return re.findall(r"\w+", text.lower())


def _query_commands(query: str) -> set[str]:
    return {match.group(1).lower() for match in COMMAND_RE.finditer(query)}


def rerank_results(query: str, results: list[dict], top_k: int) -> list[dict]:
    """Rerank recalled chunks using EDA-aware lexical and metadata signals."""
    if not results:
        return []

    query_tokens = _tokenize(query)
    if not query_tokens:
        return results[:top_k]

    query_counts = Counter(query_tokens)
    query_terms = set(query_tokens)
    commands = _query_commands(query)

    reranked: list[dict] = []
    for result in results:
        chunk = result["chunk"]
        text = chunk.get("text", "")
        section = chunk.get("section", "")
        command = str(chunk.get("command") or "").lower()
        haystack = f"{section}\n{text}".lower()
        chunk_terms = set(_tokenize(haystack))

        overlap = len(query_terms & chunk_terms) / max(len(query_terms), 1)
        weighted_hits = sum(query_counts[t] for t in query_terms if t in chunk_terms)
        lexical_score = weighted_hits / max(sum(query_counts.values()), 1)

        phrase_bonus = 0.25 if query.lower() in haystack else 0.0
        command_bonus = 0.35 if command and command in commands else 0.0
        section_bonus = 0.12 if section and any(t in section.lower() for t in query_terms) else 0.0
        type_bonus = 0.08 if chunk.get("chunk_type") in {"command_ref", "reference"} else 0.0

        recall_score = float(result.get("score", 0.0))
        rerank_score = (
            recall_score
            + 0.45 * overlap
            + 0.35 * lexical_score
            + phrase_bonus
            + command_bonus
            + section_bonus
            + type_bonus
        )

        reranked.append({
            **result,
            "score": rerank_score,
            "recall_score": recall_score,
            "rerank_signals": {
                "overlap": overlap,
                "lexical": lexical_score,
                "command": command_bonus,
                "section": section_bonus,
            },
        })

    return sorted(reranked, key=lambda item: item["score"], reverse=True)[:top_k]
