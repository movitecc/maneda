import { QueryMode } from '../types'

const MODES: Array<{ value: QueryMode; label: string }> = [
  { value: 'normal', label: 'Normal' },
  { value: 'deep_research', label: 'Deep Research' },
]

interface Props {
  value: QueryMode
  onChange: (value: QueryMode) => void
}

export default function ModeSelector({ value, onChange }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase text-slate-500">Mode</span>
      <div className="grid grid-cols-2 rounded-md border border-slate-200 bg-slate-100 p-1">
        {MODES.map(mode => (
          <button
            key={mode.value}
            type="button"
            onClick={() => onChange(mode.value)}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
              value === mode.value ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>
    </div>
  )
}
