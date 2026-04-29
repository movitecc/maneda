import { useEffect, useRef, useState } from 'react'
import { Message, QueryMode, SearchScope } from '../types'
import AnswerView from './AnswerView'
import ModeSelector from './ModeSelector'
import ScopeSelector, { SCOPE_LABELS } from './ScopeSelector'

interface Props {
  mode: QueryMode
  scope: SearchScope
  messages: Message[]
  onModeChange: (mode: QueryMode) => void
  onScopeChange: (scope: SearchScope) => void
  onQuery: (question: string) => void
  onClear: () => void
  isQuerying: boolean
}

const PLACEHOLDERS: Record<SearchScope, string> = {
  all_tools: 'Ask across all uploaded EDA manuals...',
  synopsys: 'Ask within Synopsys manuals...',
  cadence: 'Ask within Cadence manuals...',
  siemens_mentor: 'Ask within Siemens EDA / Mentor manuals...',
}

export default function Chat({
  mode,
  scope,
  messages,
  onModeChange,
  onScopeChange,
  onQuery,
  onClear,
  isQuerying,
}: Props) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const question = input.trim()
    if (!question || isQuerying) return
    onQuery(question)
    setInput('')
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-slate-100">
      <div className="border-b border-slate-200 bg-white px-5 py-4">
        <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
          <ModeSelector value={mode} onChange={onModeChange} />
          <ScopeSelector value={scope} onChange={onScopeChange} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-3xl flex-col justify-center">
            <div className="mb-5">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Ask the indexed manuals</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                Normal mode is tuned for command, option, and syntax lookup. Deep Research is better for workflow questions that need several source passages.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                'report_timing 怎么用？',
                'set_false_path 的 -through 是什么意思？',
                '我想检查 clock tree 有没有异常，用哪些命令？',
              ].map(example => (
                <button
                  key={example}
                  type="button"
                  onClick={() => onQuery(example)}
                  className="min-h-24 rounded-md border border-slate-200 bg-white px-4 py-3 text-left text-sm leading-5 text-slate-700 shadow-sm transition-colors hover:border-slate-400 hover:text-slate-950"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-5xl space-y-5">
            {messages.map(message => (
              <div key={message.id} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={`max-w-[88%] rounded-md px-4 py-3 shadow-sm ${
                    message.role === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-900'
                  }`}
                >
                  {message.response ? (
                    <AnswerView response={message.response} />
                  ) : (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</div>
                  )}
                </div>
              </div>
            ))}
            {isQuerying && <div className="text-sm text-slate-500">Retrieving from {SCOPE_LABELS[scope]}...</div>}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-slate-200 bg-white p-4">
        <form onSubmit={handleSubmit} className="mx-auto flex max-w-5xl gap-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
            placeholder={PLACEHOLDERS[scope]}
            className="input-field min-h-[44px] flex-1 resize-none"
            rows={1}
            disabled={isQuerying}
          />
          <button type="submit" disabled={!input.trim() || isQuerying} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
            Ask
          </button>
          {messages.length > 0 && (
            <button type="button" onClick={onClear} className="btn-secondary">
              Clear
            </button>
          )}
        </form>
      </div>
    </div>
  )
}
