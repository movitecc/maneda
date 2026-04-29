import { useEffect, useMemo, useState } from 'react'
import { EmbeddingSettings, EmbeddingStatus, LLMProvider, LLMSettings as LLMSettingsType } from '../types'

interface Props {
  settings: LLMSettingsType
  onSave: (settings: LLMSettingsType) => Promise<void>
  onTest: (settings: LLMSettingsType) => Promise<{ ok: boolean; message: string }>
  embeddingSettings: EmbeddingSettings
  onSaveEmbedding: (settings: EmbeddingSettings) => Promise<void>
  onTestEmbedding: (settings: EmbeddingSettings) => Promise<EmbeddingStatus>
  onDownloadEmbedding: (model: string) => Promise<EmbeddingStatus>
}

export default function LLMSettings({
  settings,
  onSave,
  onTest,
  embeddingSettings,
  onSaveEmbedding,
  onTestEmbedding,
  onDownloadEmbedding,
}: Props) {
  const [draft, setDraft] = useState<LLMSettingsType>(settings)
  const [embeddingDraft, setEmbeddingDraft] = useState<EmbeddingSettings>(embeddingSettings)
  const [message, setMessage] = useState('')
  const [embeddingMessage, setEmbeddingMessage] = useState('')
  const [isEmbeddingBusy, setIsEmbeddingBusy] = useState(false)
  const providers = settings.providers || {}
  const selected = providers[draft.provider]
  const models = useMemo(() => selected?.models || [draft.model].filter(Boolean), [selected, draft.model])

  useEffect(() => setDraft(settings), [settings])
  useEffect(() => setEmbeddingDraft(embeddingSettings), [embeddingSettings])

  function setProvider(provider: LLMProvider) {
    const preset = providers[provider]
    setDraft({
      ...draft,
      provider,
      model: preset?.models[0] || '',
      endpoint: preset?.base_url || '',
      base_url: preset?.base_url || '',
      api_key_env: preset?.api_key_env || '',
    })
  }

  return (
    <div className="flex min-w-0 flex-1 overflow-auto bg-slate-100 p-5">
      <div className="w-full max-w-3xl space-y-5">
      <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">LLM Settings</h2>
        <p className="mt-1 text-sm text-slate-500">Configure one OpenAI-compatible provider for both Normal and Deep Research modes.</p>
        <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">LLM Provider</label>
          <select className="input-field" value={draft.provider} onChange={e => setProvider(e.target.value as LLMProvider)}>
            {Object.entries(providers).map(([key, provider]) => (
              <option key={key} value={key}>{provider.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Model</label>
          {draft.provider === 'custom' ? (
            <input
              className="input-field"
              value={draft.model}
              onChange={e => setDraft({ ...draft, model: e.target.value })}
              placeholder="Enter custom model name"
            />
          ) : (
            <select className="input-field" value={draft.model} onChange={e => setDraft({ ...draft, model: e.target.value })}>
              {models.map(model => <option key={model} value={model}>{model}</option>)}
            </select>
          )}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Base URL</label>
          <input className="input-field" value={draft.endpoint} onChange={e => setDraft({ ...draft, endpoint: e.target.value, base_url: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">API Key</label>
          <input className="input-field" type="password" value={draft.api_key || ''} onChange={e => setDraft({ ...draft, api_key: e.target.value })} placeholder="Stored masked; never returned after save" />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              const result = await onTest(draft)
              setMessage(result.message)
            }}
          >
            Test Connection
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={async () => {
              await onSave(draft)
              setMessage('Settings saved')
            }}
          >
            Save
          </button>
        </div>
        {message && <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">{message}</div>}
        </div>
      </section>

      <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Embedding Retrieval</h2>
            <p className="mt-1 text-sm text-slate-500">Dense embeddings improve natural-language questions. Exact command lookup still uses BM25 fallback.</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={embeddingDraft.enabled}
              onChange={e => setEmbeddingDraft({ ...embeddingDraft, enabled: e.target.checked })}
            />
            Enable
          </label>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Model Source</label>
            <select
              className="input-field"
              value={embeddingDraft.source}
              onChange={e => setEmbeddingDraft({ ...embeddingDraft, source: e.target.value as EmbeddingSettings['source'] })}
            >
              <option value="huggingface">Download by model name</option>
              <option value="local">Load from local path</option>
            </select>
          </div>

          {embeddingDraft.source === 'huggingface' ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Embedding Model</label>
              <input
                className="input-field"
                value={embeddingDraft.model}
                onChange={e => setEmbeddingDraft({ ...embeddingDraft, model: e.target.value })}
                placeholder="BAAI/bge-m3"
              />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Local Model Path</label>
              <div className="flex gap-2">
                <input
                  className="input-field"
                  value={embeddingDraft.local_path}
                  onChange={e => setEmbeddingDraft({ ...embeddingDraft, local_path: e.target.value })}
                  placeholder="/path/to/sentence-transformers/model"
                />
                <label className="btn-secondary shrink-0 cursor-pointer">
                  Select
                  <input
                    type="file"
                    className="hidden"
                    // @ts-expect-error webkitdirectory is supported in Chromium/Electron.
                    webkitdirectory=""
                    directory=""
                    onChange={e => {
                      const file = e.target.files?.[0]
                      const relative = file?.webkitRelativePath?.split('/')[0]
                      if (relative) setEmbeddingDraft({ ...embeddingDraft, local_path: relative })
                    }}
                  />
                </label>
              </div>
              <p className="mt-1 text-xs text-slate-500">For browser builds, selecting a directory can only infer the folder name. Paste the full path when needed.</p>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Batch Size</label>
            <input
              className="input-field"
              type="number"
              min={1}
              max={128}
              value={embeddingDraft.batch_size}
              onChange={e => setEmbeddingDraft({ ...embeddingDraft, batch_size: Number(e.target.value) || 1 })}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={isEmbeddingBusy}
              onClick={async () => {
                setIsEmbeddingBusy(true)
                try {
                  const result = await onTestEmbedding(embeddingDraft)
                  setEmbeddingMessage(result.message)
                } finally {
                  setIsEmbeddingBusy(false)
                }
              }}
            >
              Test Model
            </button>
            {embeddingDraft.source === 'huggingface' && (
              <button
                type="button"
                className="btn-secondary"
                disabled={isEmbeddingBusy || !embeddingDraft.model.trim()}
                onClick={async () => {
                  setIsEmbeddingBusy(true)
                  try {
                    const result = await onDownloadEmbedding(embeddingDraft.model)
                    setEmbeddingMessage(result.message)
                  } finally {
                    setIsEmbeddingBusy(false)
                  }
                }}
              >
                Download Model
              </button>
            )}
            <button
              type="button"
              className="btn-primary"
              disabled={isEmbeddingBusy}
              onClick={async () => {
                await onSaveEmbedding(embeddingDraft)
                setEmbeddingMessage('Embedding settings saved')
              }}
            >
              Save Embedding
            </button>
          </div>

          {embeddingMessage && (
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              {embeddingMessage}
            </div>
          )}
        </div>
      </section>
      </div>
    </div>
  )
}
