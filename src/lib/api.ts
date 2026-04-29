import { DocumentRecord, EmbeddingSettings, EmbeddingStatus, LLMSettings, QueryMode, QueryResponse, SearchScope } from '../types'

const API_BASE = window.location.protocol === 'file:' ? 'http://127.0.0.1:8000' : ''

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init)
  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Request failed: ${response.status}`)
  }
  return response.json() as Promise<T>
}

const PROVIDERS: NonNullable<LLMSettings['providers']> = {
  openai: {
    label: 'OpenAI',
    base_url: 'https://api.openai.com/v1',
    api_key_env: 'OPENAI_API_KEY',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini'],
  },
  deepseek: {
    label: 'DeepSeek',
    base_url: 'https://api.deepseek.com/v1',
    api_key_env: 'DEEPSEEK_API_KEY',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
  qwen: {
    label: 'Qwen / DashScope',
    base_url: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    api_key_env: 'DASHSCOPE_API_KEY',
    models: ['qwen-plus', 'qwen-max'],
  },
  kimi: {
    label: 'Kimi / Moonshot',
    base_url: 'https://api.moonshot.cn/v1',
    api_key_env: 'MOONSHOT_API_KEY',
    models: ['moonshot-v1-8k', 'moonshot-v1-32k'],
  },
  glm: {
    label: 'GLM / Z.ai',
    base_url: 'https://open.bigmodel.cn/api/paas/v4',
    api_key_env: 'ZAI_API_KEY',
    models: ['glm-4-plus', 'glm-4-air'],
  },
  minimax: {
    label: 'MiniMax',
    base_url: 'https://api.minimax.chat/v1',
    api_key_env: 'MINIMAX_API_KEY',
    models: ['MiniMax-Text-01'],
  },
  openrouter: {
    label: 'OpenRouter',
    base_url: 'https://openrouter.ai/api/v1',
    api_key_env: 'OPENROUTER_API_KEY',
    models: ['openai/gpt-4o-mini', 'deepseek/deepseek-chat'],
  },
  ollama: {
    label: 'Ollama / Local',
    base_url: 'http://127.0.0.1:11434/v1',
    api_key_env: '',
    models: ['llama3.1', 'qwen2.5'],
  },
  custom: {
    label: 'Custom OpenAI-compatible',
    base_url: '',
    api_key_env: '',
    models: ['custom-model'],
  },
}

function normalizeDocument(doc: Record<string, unknown>): DocumentRecord {
  const filename = String(doc.file_name || doc.filename || 'Untitled.pdf')
  return {
    id: String(doc.id),
    vendor: (doc.vendor || 'other') as DocumentRecord['vendor'],
    tool: String(doc.tool || ''),
    version: doc.version ? String(doc.version) : '',
    doc_type: (doc.doc_type || 'user_guide') as DocumentRecord['doc_type'],
    domain: doc.domain ? String(doc.domain) : '',
    title: String(doc.title || filename),
    file_name: filename,
    filename,
    file_path: doc.file_path ? String(doc.file_path) : undefined,
    page_count: Number(doc.page_count || 0),
    chunk_count: Number(doc.chunk_count || 0),
    status: (doc.status || 'uploaded') as DocumentRecord['status'],
    created_at: doc.created_at ? String(doc.created_at) : undefined,
    updated_at: doc.updated_at ? String(doc.updated_at) : undefined,
    error: doc.error ? String(doc.error) : undefined,
  }
}

function normalizeSettings(raw: Partial<LLMSettings>): LLMSettings {
  const provider = raw.provider || 'deepseek'
  const preset = PROVIDERS[provider] || PROVIDERS.deepseek
  return {
    provider,
    model: raw.model || preset.models[0],
    endpoint: raw.endpoint || raw.base_url || preset.base_url,
    base_url: raw.endpoint || raw.base_url || preset.base_url,
    api_key: raw.api_key || '',
    api_key_env: raw.api_key_env || preset.api_key_env,
    providers: PROVIDERS,
    max_tokens: raw.max_tokens || 2048,
    temperature: raw.temperature ?? 0.3,
  }
}

function normalizeEmbeddingSettings(raw: Partial<EmbeddingSettings>): EmbeddingSettings {
  return {
    enabled: raw.enabled ?? true,
    source: raw.source || 'huggingface',
    model: raw.model || 'BAAI/bge-m3',
    local_path: raw.local_path || '',
    batch_size: raw.batch_size || 16,
  }
}

function settingsForBackend(settings: LLMSettings) {
  return {
    provider: settings.provider,
    endpoint: settings.endpoint || settings.base_url || '',
    api_key: settings.api_key?.includes('***') ? '' : settings.api_key || '',
    model: settings.model,
    max_tokens: settings.max_tokens || 2048,
    temperature: settings.temperature ?? 0.3,
  }
}

export function queryManeda(mode: QueryMode, scope: SearchScope, query: string, topK = 5) {
  return request<QueryResponse>('/api/query/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, scope, query, top_k: topK }),
  }).then(response => ({
    ...response,
    scope,
    sources: response.sources.map(source => ({
      ...source,
      document_title: source.document_title || source.filename || source.tool || 'Manual',
      section_title: source.section_title || source.section || '',
      chunk_id: source.chunk_id || `${source.document_id}-${source.pages || source.page_start || 'source'}`,
    })),
  }))
}

export function listDocuments() {
  return request<{ documents: Record<string, unknown>[] }>('/api/documents/').then(result => ({
    documents: result.documents.map(normalizeDocument),
  }))
}

export function uploadDocument(file: File, metadata: Pick<DocumentRecord, 'vendor' | 'tool' | 'version' | 'doc_type' | 'domain'>) {
  const body = new FormData()
  body.append('file', file)
  body.append('vendor', metadata.vendor)
  body.append('tool', metadata.tool)
  body.append('version', metadata.version || '')
  body.append('doc_type', metadata.doc_type)
  body.append('domain', metadata.domain || '')
  return request<{ document_id: string; status: string }>('/api/documents/upload', {
    method: 'POST',
    body,
  })
}

export function indexDocument(documentId: string) {
  return request<{ document_id: string; status: string }>(`/api/documents/${documentId}/index`, {
    method: 'POST',
  })
}

export function getLLMSettings() {
  return request<Partial<LLMSettings>>('/api/settings/llm').then(normalizeSettings)
}

export function saveLLMSettings(settings: LLMSettings) {
  return request<{ status: string }>('/api/settings/llm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settingsForBackend(settings)),
  }).then(() => normalizeSettings(settings))
}

export function testLLMSettings(settings: LLMSettings) {
  return request<{ success?: boolean; ok?: boolean; message: string }>('/api/settings/llm/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settingsForBackend(settings)),
  }).then(result => ({ ok: Boolean(result.ok ?? result.success), message: result.message }))
}

export function getEmbeddingSettings() {
  return request<Partial<EmbeddingSettings>>('/api/settings/embedding').then(normalizeEmbeddingSettings)
}

export function saveEmbeddingSettings(settings: EmbeddingSettings) {
  return request<EmbeddingSettings>('/api/settings/embedding', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  }).then(normalizeEmbeddingSettings)
}

export function testEmbeddingSettings(settings: EmbeddingSettings) {
  return request<EmbeddingStatus>('/api/settings/embedding/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  })
}

export function downloadEmbeddingModel(model: string) {
  return request<EmbeddingStatus>('/api/settings/embedding/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model }),
  })
}
