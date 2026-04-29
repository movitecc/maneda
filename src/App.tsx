import { useEffect, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import Chat from './components/Chat'
import DocumentLibrary, { UploadMetadata } from './components/DocumentLibrary'
import LLMSettings from './components/LLMSettings'
import { downloadEmbeddingModel, getEmbeddingSettings, getLLMSettings, indexDocument, listDocuments, queryManeda, saveEmbeddingSettings, saveLLMSettings, testEmbeddingSettings, testLLMSettings, uploadDocument } from './lib/api'
import { DocumentRecord, EmbeddingSettings, LLMSettings as LLMSettingsType, Message, QueryMode, SearchScope } from './types'

type View = 'query' | 'documents' | 'settings'

const EMPTY_SETTINGS: LLMSettingsType = {
  provider: 'deepseek',
  model: 'deepseek-chat',
  endpoint: 'https://api.deepseek.com/v1',
  api_key: '',
  providers: {},
}

const EMPTY_EMBEDDING_SETTINGS: EmbeddingSettings = {
  enabled: true,
  source: 'huggingface',
  model: 'BAAI/bge-m3',
  local_path: '',
  batch_size: 16,
}

export default function App() {
  const [view, setView] = useState<View>('query')
  const [mode, setMode] = useState<QueryMode>('normal')
  const [scope, setScope] = useState<SearchScope>('all_tools')
  const [messages, setMessages] = useState<Message[]>([])
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [settings, setSettings] = useState<LLMSettingsType>(EMPTY_SETTINGS)
  const [embeddingSettings, setEmbeddingSettings] = useState<EmbeddingSettings>(EMPTY_EMBEDDING_SETTINGS)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void refresh()
  }, [])

  async function refresh() {
    try {
      setError('')
      const [docs, llm, embedding] = await Promise.all([listDocuments(), getLLMSettings(), getEmbeddingSettings()])
      setDocuments(docs.documents)
      setSettings(llm)
      setEmbeddingSettings(embedding)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function handleQuery(question: string) {
    const userMessage: Message = { id: uuidv4(), role: 'user', content: question, timestamp: Date.now() }
    setMessages(prev => [...prev, userMessage])
    setIsBusy(true)
    try {
      const response = await queryManeda(mode, scope, question)
      setMessages(prev => [
        ...prev,
        {
          id: uuidv4(),
          role: 'assistant',
          content: response.answer,
          response,
          timestamp: Date.now(),
        },
      ])
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: uuidv4(),
          role: 'assistant',
          content: `Error: ${err instanceof Error ? err.message : String(err)}`,
          timestamp: Date.now(),
        },
      ])
    } finally {
      setIsBusy(false)
    }
  }

  async function handleUpload(file: File, metadata: UploadMetadata) {
    setIsBusy(true)
    try {
      const uploaded = await uploadDocument(file, metadata)
      await indexDocument(uploaded.document_id)
      await refresh()
    } finally {
      setIsBusy(false)
    }
  }

  async function handleIndex(documentId: string) {
    setIsBusy(true)
    try {
      await indexDocument(documentId)
      await refresh()
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="flex h-screen bg-slate-100 text-slate-950">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="text-base font-semibold tracking-tight">Maneda</div>
          <div className="mt-1 text-xs text-slate-500">EDA manual assistant</div>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {[
            ['query', 'Query workspace'],
            ['documents', 'Document library'],
            ['settings', 'LLM settings'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key as View)}
              className={`rounded-md px-3 py-2 text-left text-sm font-medium transition-colors ${
                view === key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-200 p-4 text-xs text-slate-500">
          <div className="font-medium text-slate-700">{documents.length} manuals tracked</div>
          <div className="mt-1">{documents.filter(doc => doc.status === 'indexed').length} indexed</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center border-b border-slate-200 bg-white px-5">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              {view === 'query' ? 'Query workspace' : view === 'documents' ? 'Document library' : 'LLM settings'}
            </div>
            <div className="text-xs text-slate-500">
              {view === 'query' ? 'Source-grounded lookup across indexed vendor manuals' : view === 'documents' ? 'Upload, index, and review local manuals' : 'OpenAI-compatible provider configuration'}
            </div>
          </div>
          <div className="flex-1" />
          {isBusy && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">Working</span>}
        </header>

        {error && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-sm text-red-700">
            Backend unavailable: {error}
          </div>
        )}

        <main className="flex min-h-0 flex-1 overflow-hidden">
          {view === 'query' && (
            <Chat
              mode={mode}
              scope={scope}
              messages={messages}
              onModeChange={setMode}
              onScopeChange={setScope}
              onQuery={handleQuery}
              onClear={() => setMessages([])}
              isQuerying={isBusy}
            />
          )}
          {view === 'documents' && (
            <DocumentLibrary documents={documents} onUpload={handleUpload} onIndex={handleIndex} isBusy={isBusy} />
          )}
          {view === 'settings' && (
            <LLMSettings
              settings={settings}
              onSave={async next => {
                const saved = await saveLLMSettings(next)
                setSettings(saved)
              }}
              onTest={testLLMSettings}
              embeddingSettings={embeddingSettings}
              onSaveEmbedding={async next => {
                const saved = await saveEmbeddingSettings(next)
                setEmbeddingSettings(saved)
              }}
              onTestEmbedding={testEmbeddingSettings}
              onDownloadEmbedding={downloadEmbeddingModel}
            />
          )}
        </main>
      </div>
    </div>
  )
}
