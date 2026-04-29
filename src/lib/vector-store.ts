import { Chunk, VectorStore } from '../types'
import { buildVocabulary, embed, cosineSimilarity } from './embeddings'

interface EmbeddingState {
  vocab: Map<string, number>
  docFreqs: Map<string, number>
  docCount: number
}

let embeddingState: EmbeddingState | null = null

function detectVendor(fileName: string): 'synopsys' | 'cadence' | 'mentor' | 'other' {
  const lower = fileName.toLowerCase()
  if (lower.includes('icc') || lower.includes('synopsys') || lower.includes('dc_') || lower.includes('design_compiler') || lower.includes('primetime') || lower.includes('star')) return 'synopsys'
  if (lower.includes('virtuoso') || lower.includes('cadence') || lower.includes('innovus') || lower.includes('genus') || lower.includes('spectre')) return 'cadence'
  if (lower.includes('calibre') || lower.includes('mentor') || lower.includes('questa') || lower.includes('modelsim') || lower.includes('siemens')) return 'mentor'
  return 'other'
}

export function splitIntoChunks(text: string, fileName: string, chunkSize = 500, overlap = 100): Chunk[] {
  const vendor = detectVendor(fileName)
  const chunks: Chunk[] = []
  const sentences = text.split(/(?<=[.!?])\s+/)
  let current = ''
  let pageNum = 1
  let chunkIdx = 0

  for (const sentence of sentences) {
    // Track page numbers from PDF markers
    const pageMatch = sentence.match(/(?:page|p\.)\s*(\d+)/i)
    if (pageMatch) pageNum = parseInt(pageMatch[1])

    if (current.length + sentence.length > chunkSize && current.length > 0) {
      chunks.push({
        id: `${fileName}-${chunkIdx}`,
        text: current.trim(),
        fileName,
        toolVendor: vendor,
        pageNumber: pageNum,
        embedding: [],
      })
      // Keep overlap
      const words = current.split(/\s+/)
      current = words.slice(-overlap / 5).join(' ') + ' ' + sentence
      chunkIdx++
    } else {
      current += (current ? ' ' : '') + sentence
    }
  }

  if (current.trim()) {
    chunks.push({
      id: `${fileName}-${chunkIdx}`,
      text: current.trim(),
      fileName,
      toolVendor: vendor,
      pageNumber: pageNum,
      embedding: [],
    })
  }

  return chunks
}

export function buildIndex(chunks: Chunk[]): void {
  const texts = chunks.map(c => c.text)
  const vocab = buildVocabulary(texts)
  const docCount = chunks.length

  // Document frequencies
  const docFreqs = new Map<string, number>()
  for (const text of texts) {
    const tokens = new Set(text.toLowerCase().split(/\s+/))
    for (const token of tokens) {
      docFreqs.set(token, (docFreqs.get(token) || 0) + 1)
    }
  }

  // Embed all chunks
  for (const chunk of chunks) {
    chunk.embedding = embed(chunk.text, vocab, docCount, docFreqs)
  }

  embeddingState = { vocab, docFreqs, docCount }
}

export function search(query: string, chunks: Chunk[], topK = 5): Chunk[] {
  if (!embeddingState || chunks.length === 0) return []

  const queryVec = embed(query, embeddingState.vocab, embeddingState.docCount, embeddingState.docFreqs)
  
  const scored = chunks
    .filter(c => c.embedding.length > 0)
    .map(chunk => ({
      chunk,
      score: cosineSimilarity(queryVec, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)

  return scored.map(s => s.chunk)
}
