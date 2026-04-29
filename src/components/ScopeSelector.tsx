import { SearchScope } from '../types'

export const SCOPE_LABELS: Record<SearchScope, string> = {
  all_tools: 'All Tools',
  synopsys: 'Synopsys',
  cadence: 'Cadence',
  siemens_mentor: 'Siemens / Mentor',
}

const SCOPES = Object.entries(SCOPE_LABELS) as Array<[SearchScope, string]>

interface Props {
  value: SearchScope
  onChange: (value: SearchScope) => void
}

export default function ScopeSelector({ value, onChange }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase text-slate-500">Scope</span>
      <div className="flex flex-wrap rounded-md border border-slate-200 bg-slate-100 p-1">
        {SCOPES.map(([scope, label]) => (
          <button
            key={scope}
            type="button"
            onClick={() => onChange(scope)}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              value === scope ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
