"""TF-IDF vector search with cosine similarity."""
import re
import numpy as np
from typing import List, Dict


class VectorSearch:
    def __init__(self):
        self.chunks: list[dict] = []
        self.vectors: np.ndarray | None = None
        self.vocab: dict[str, int] = {}
        self.idf: np.ndarray | None = None

    def _tokenize(self, text: str) -> list[str]:
        return re.findall(r'\w+', text.lower())

    def index(self, chunks: list[dict]):
        self.chunks = chunks
        if not chunks:
            return

        # Build vocabulary
        doc_freqs: dict[str, int] = {}
        all_tokens: list[list[str]] = []
        for chunk in chunks:
            tokens = self._tokenize(chunk.get("text", ""))
            all_tokens.append(tokens)
            for term in set(tokens):
                doc_freqs[term] = doc_freqs.get(term, 0) + 1

        self.vocab = {term: i for i, term in enumerate(doc_freqs)}
        n_docs = len(chunks)
        n_terms = len(self.vocab)

        # IDF
        self.idf = np.zeros(n_terms)
        for term, idx in self.vocab.items():
            self.idf[idx] = np.log((n_docs + 1) / (doc_freqs[term] + 1)) + 1

        # TF-IDF vectors
        self.vectors = np.zeros((n_docs, n_terms))
        for i, tokens in enumerate(all_tokens):
            tf: dict[str, int] = {}
            for t in tokens:
                tf[t] = tf.get(t, 0) + 1
            for term, count in tf.items():
                if term in self.vocab:
                    idx = self.vocab[term]
                    self.vectors[i, idx] = count * self.idf[idx]

        # Normalize
        norms = np.linalg.norm(self.vectors, axis=1, keepdims=True)
        norms[norms == 0] = 1
        self.vectors = self.vectors / norms

    def search(self, query: str, top_k: int = 10) -> list[dict]:
        if self.vectors is None or not self.chunks:
            return []

        tokens = self._tokenize(query)
        vec = np.zeros(len(self.vocab))
        tf: dict[str, int] = {}
        for t in tokens:
            tf[t] = tf.get(t, 0) + 1
        for term, count in tf.items():
            if term in self.vocab:
                idx = self.vocab[term]
                vec[idx] = count * self.idf[idx]

        norm = np.linalg.norm(vec)
        if norm == 0:
            return []
        vec = vec / norm

        scores = self.vectors @ vec
        ranked = np.argsort(scores)[::-1][:top_k]
        results = []
        for idx in ranked:
            if scores[idx] > 0:
                results.append({
                    "chunk_id": self.chunks[idx].get("id", str(idx)),
                    "score": float(scores[idx]),
                    "chunk": self.chunks[idx],
                })
        return results
