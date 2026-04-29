import { QueryResponse } from '../types'
import { SCOPE_LABELS } from './ScopeSelector'

interface Props {
  response: QueryResponse
}

export default function AnswerView({ response }: Props) {
  return (
    <div className="space-y-3">
      <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <div className="grid gap-1 sm:grid-cols-2">
          <div>
            Mode: <span className="font-medium text-slate-950">{response.mode === 'normal' ? 'Normal' : 'Deep Research'}</span>
          </div>
          <div>
            Scope: <span className="font-medium text-slate-950">{SCOPE_LABELS[response.scope]}</span>
          </div>
          <div>
            Matched Vendors: <span className="font-medium text-slate-950">{response.matched_vendors.join(', ') || 'None'}</span>
          </div>
          <div>
            Matched Tools: <span className="font-medium text-slate-950">{response.matched_tools.join(', ') || 'None'}</span>
          </div>
        </div>
      </div>

      <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900">{response.answer}</div>

      {response.sources.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase text-slate-500">Sources</p>
          {response.sources.map(source => (
            <div key={source.chunk_id} className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <div className="font-medium text-slate-950">{source.document_title}</div>
              <div>
                {source.vendor} · {source.tool}
                {source.version ? ` ${source.version}` : ''} · {source.section_title || 'Unsectioned'}
                {source.pages ? ` · pages ${source.pages}` : source.page_start ? ` · pages ${source.page_start}${source.page_end && source.page_end !== source.page_start ? `-${source.page_end}` : ''}` : ''}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
