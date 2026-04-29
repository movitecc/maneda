export type QueryMode = 'normal' | 'deep_research'

export type SearchScope = 'all_tools' | 'synopsys' | 'cadence' | 'siemens_mentor'

export type Vendor = 'synopsys' | 'cadence' | 'siemens_mentor' | 'other'

export type Confidence = 'high' | 'medium' | 'low'

export interface SourceReference {
  document_id: string
  document_title: string
  filename?: string
  vendor: Vendor
  tool: string
  version?: string
  page_start?: number
  page_end?: number
  pages?: string
  section_title?: string
  section?: string
  chunk_id: string
  score?: number
}

export interface QueryResponse {
  mode: QueryMode
  scope: SearchScope
  answer: string
  confidence: Confidence
  matched_vendors: string[]
  matched_tools: string[]
  sources: SourceReference[]
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  response?: QueryResponse
}

export interface DocumentRecord {
  id: string
  vendor: Vendor
  tool: string
  version?: string
  doc_type: 'user_guide' | 'command_reference' | 'tutorial' | 'application_note' | 'release_notes' | 'other'
  domain?: 'STA' | 'PnR' | 'DRC' | 'LVS' | 'Simulation' | 'DFT' | 'Formal' | 'Power' | 'Other' | string
  title: string
  file_name: string
  filename?: string
  file_path?: string
  page_count?: number
  chunk_count?: number
  status: 'uploaded' | 'parsing' | 'indexing' | 'indexed' | 'failed' | 'error'
  created_at?: string
  updated_at?: string
  error?: string
}

export type LLMProvider =
  | 'openai'
  | 'deepseek'
  | 'qwen'
  | 'kimi'
  | 'glm'
  | 'minimax'
  | 'openrouter'
  | 'ollama'
  | 'custom'

export interface ProviderPreset {
  label: string
  base_url: string
  api_key_env: string
  models: string[]
}

export interface LLMSettings {
  provider: LLMProvider
  model: string
  endpoint: string
  base_url?: string
  api_key?: string
  api_key_env?: string
  providers?: Record<string, ProviderPreset>
  max_tokens?: number
  temperature?: number
}

export interface EmbeddingSettings {
  enabled: boolean
  source: 'huggingface' | 'local'
  model: string
  local_path: string
  batch_size: number
}

export interface EmbeddingStatus {
  ok: boolean
  status: 'ready' | 'fallback' | 'disabled' | string
  message: string
  model_ref?: string
  dimension?: number
}

export interface Source {
  fileName: string
  pageNumber?: number
  text?: string
}

export interface Settings {
  endpoint: string
  apiKey: string
  model: string
}

export interface Chunk {
  id: string
  text: string
  fileName: string
  toolVendor: 'synopsys' | 'cadence' | 'mentor' | 'other'
  pageNumber: number
  embedding: number[]
}

export interface VectorStore {
  chunks: Chunk[]
}
