// TF-IDF based embedding for local vector search (no external API needed)

const VOCAB_SIZE = 5000

// Simple tokenizer
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1)
}

// Build vocabulary from corpus
export function buildVocabulary(texts: string[]): Map<string, number> {
  const vocab = new Map<string, number>()
  const termFreq = new Map<string, number>()

  for (const text of texts) {
    const tokens = new Set(tokenize(text))
    for (const token of tokens) {
      termFreq.set(token, (termFreq.get(token) || 0) + 1)
    }
  }

  // Sort by frequency and take top VOCAB_SIZE
  const sorted = [...termFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, VOCAB_SIZE)

  sorted.forEach(([term], idx) => vocab.set(term, idx))
  return vocab
}

// Compute TF-IDF embedding
export function embed(text: string, vocab: Map<string, number>, docCount: number, docFreqs: Map<string, number>): number[] {
  const vector = new Array(vocab.size).fill(0)
  const tokens = tokenize(text)
  const tf = new Map<string, number>()

  // Term frequency
  for (const token of tokens) {
    tf.set(token, (tf.get(token) || 0) + 1)
  }

  // TF-IDF
  for (const [term, count] of tf) {
    const idx = vocab.get(term)
    if (idx !== undefined) {
      const tf_val = count / tokens.length
      const df = docFreqs.get(term) || 1
      const idf = Math.log(docCount / df)
      vector[idx] = tf_val * idf
    }
  }

  // Normalize
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0))
  if (norm > 0) {
    for (let i = 0; i < vector.length; i++) vector[i] /= norm
  }

  return vector
}

// Cosine similarity
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0
  let dot = 0, normA = 0, normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom > 0 ? dot / denom : 0
}
