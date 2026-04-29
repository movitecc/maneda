"""BM25 keyword search."""
import math
import re
from collections import Counter, defaultdict
from typing import List, Dict


class BM25Search:
    def __init__(self, k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.chunks: list[dict] = []
        self.doc_freqs: dict[str, int] = defaultdict(int)
        self.doc_lengths: list[int] = []
        self.avg_doc_length: float = 0.0
        self.inverted_index: dict[str, list[tuple[int, int]]] = defaultdict(list)
        self.num_docs: int = 0

    def _tokenize(self, text: str) -> list[str]:
        return re.findall(r'\w+', text.lower())

    def index(self, chunks: list[dict]):
        self.chunks = chunks
        self.num_docs = len(chunks)
        total_len = 0
        for i, chunk in enumerate(chunks):
            tokens = self._tokenize(chunk.get("text", ""))
            self.doc_lengths.append(len(tokens))
            total_len += len(tokens)
            tf = Counter(tokens)
            for term, count in tf.items():
                self.inverted_index[term].append((i, count))
                self.doc_freqs[term] += 1
        self.avg_doc_length = total_len / max(self.num_docs, 1)

    def search(self, query: str, top_k: int = 10) -> list[dict]:
        if not self.chunks:
            return []
        query_tokens = self._tokenize(query)
        scores = [0.0] * self.num_docs
        for term in query_tokens:
            if term not in self.inverted_index:
                continue
            df = self.doc_freqs.get(term, 1)
            idf = math.log((self.num_docs - df + 0.5) / (df + 0.5) + 1)
            for doc_idx, tf in self.inverted_index[term]:
                dl = self.doc_lengths[doc_idx]
                tf_norm = (tf * (self.k1 + 1)) / (tf + self.k1 * (1 - self.b + self.b * dl / max(self.avg_doc_length, 1)))
                scores[doc_idx] += idf * tf_norm
        ranked = sorted(range(self.num_docs), key=lambda i: scores[i], reverse=True)[:top_k]
        results = []
        for idx in ranked:
            if scores[idx] > 0:
                results.append({
                    "chunk_id": self.chunks[idx].get("id", str(idx)),
                    "score": scores[idx],
                    "chunk": self.chunks[idx],
                })
        return results
