"""Optional dense embedding search for semantic manual retrieval."""
import logging
from pathlib import Path
from functools import lru_cache

import numpy as np

from ..config import get_embedding_settings

logger = logging.getLogger(__name__)


class DenseSearchUnavailable(RuntimeError):
    pass


def _resolve_model_ref(settings: dict) -> str:
    source = str(settings.get("source", "huggingface"))
    local_path = str(settings.get("local_path", "")).strip()
    model_name = str(settings.get("model", "")).strip()
    if source == "local":
        if not local_path:
            raise DenseSearchUnavailable("Local embedding model path is empty.")
        path = Path(local_path).expanduser()
        if not path.exists():
            raise DenseSearchUnavailable(f"Local embedding model path does not exist: {path}")
        return str(path)
    if not model_name:
        raise DenseSearchUnavailable("Embedding model name is empty.")
    return model_name


@lru_cache(maxsize=3)
def _load_model(model_ref: str):
    try:
        from sentence_transformers import SentenceTransformer
    except ImportError as exc:
        raise DenseSearchUnavailable(
            "sentence-transformers is not installed. Install backend requirements to enable dense semantic search."
        ) from exc

    try:
        return SentenceTransformer(model_ref)
    except Exception as exc:
        raise DenseSearchUnavailable(f"Could not load embedding model '{model_ref}': {exc}") from exc


def clear_dense_model_cache():
    _load_model.cache_clear()


class DenseVectorSearch:
    """Sentence-transformer semantic search.

    This is intentionally stateless per query for now. It lets the MVP improve
    natural-language retrieval without changing the stored index format yet.
    """

    def __init__(self):
        settings = get_embedding_settings()
        self.enabled = bool(settings["enabled"])
        self.model_ref = _resolve_model_ref(settings)
        self.batch_size = int(settings["batch_size"])
        self.chunks: list[dict] = []
        self.embeddings: np.ndarray | None = None
        self.model = None

    def index(self, chunks: list[dict]):
        self.chunks = chunks
        if not self.enabled or not chunks:
            return

        self.model = _load_model(self.model_ref)
        texts = [self._passage_text(chunk) for chunk in chunks]
        self.embeddings = self.model.encode(
            texts,
            batch_size=self.batch_size,
            normalize_embeddings=True,
            show_progress_bar=False,
        )

    def search(self, query: str, top_k: int = 10) -> list[dict]:
        if self.embeddings is None or self.model is None or not self.chunks:
            return []

        query_embedding = self.model.encode(
            [self._query_text(query)],
            normalize_embeddings=True,
            show_progress_bar=False,
        )[0]
        scores = np.asarray(self.embeddings) @ np.asarray(query_embedding)
        ranked = np.argsort(scores)[::-1][:top_k]

        results = []
        for idx in ranked:
            score = float(scores[idx])
            if score <= 0:
                continue
            results.append({
                "chunk_id": self.chunks[idx].get("id", str(idx)),
                "score": score,
                "chunk": self.chunks[idx],
            })
        return results

    @staticmethod
    def _query_text(query: str) -> str:
        return f"Represent this EDA manual question for retrieval: {query}"

    @staticmethod
    def _passage_text(chunk: dict) -> str:
        fields = [
            str(chunk.get("tool", "")),
            str(chunk.get("section", "")),
            str(chunk.get("command", "")),
            str(chunk.get("chunk_type", "")),
            str(chunk.get("text", "")),
        ]
        return "\n".join(field for field in fields if field.strip())


def dense_search_available() -> bool:
    settings = get_embedding_settings()
    if not settings["enabled"]:
        return False
    try:
        _load_model(_resolve_model_ref(settings))
        return True
    except DenseSearchUnavailable as exc:
        logger.warning("Dense semantic search disabled: %s", exc)
        return False


def test_dense_model(settings: dict | None = None) -> dict:
    candidate = get_embedding_settings()
    if settings:
        candidate.update(settings)
    if not candidate.get("enabled", True):
        return {"ok": True, "status": "disabled", "message": "Dense semantic retrieval is disabled."}
    try:
        model_ref = _resolve_model_ref(candidate)
        model = _load_model(model_ref)
        embedding = model.encode(["test query"], normalize_embeddings=True, show_progress_bar=False)
        dim = len(embedding[0]) if len(embedding) else 0
        return {
            "ok": True,
            "status": "ready",
            "message": f"Embedding model loaded: {model_ref}",
            "model_ref": model_ref,
            "dimension": dim,
        }
    except DenseSearchUnavailable as exc:
        return {"ok": False, "status": "fallback", "message": str(exc)}


def download_dense_model(model_name: str) -> dict:
    clear_dense_model_cache()
    try:
        model = _load_model(model_name)
        embedding = model.encode(["download test"], normalize_embeddings=True, show_progress_bar=False)
        dim = len(embedding[0]) if len(embedding) else 0
        return {
            "ok": True,
            "status": "ready",
            "message": f"Downloaded and loaded embedding model: {model_name}",
            "model_ref": model_name,
            "dimension": dim,
        }
    except DenseSearchUnavailable as exc:
        return {"ok": False, "status": "fallback", "message": str(exc), "model_ref": model_name}
