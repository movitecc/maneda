import { useRef, useState } from 'react'
import { DocumentRecord, Vendor } from '../types'

interface Props {
  documents: DocumentRecord[]
  onUpload: (file: File, metadata: UploadMetadata) => Promise<void>
  onIndex: (documentId: string) => Promise<void>
  isBusy: boolean
}

export interface UploadMetadata {
  vendor: Vendor
  tool: string
  version?: string
  doc_type: DocumentRecord['doc_type']
  domain?: DocumentRecord['domain']
}

const VENDORS: Vendor[] = ['synopsys', 'cadence', 'siemens_mentor', 'other']
const DOC_TYPES: DocumentRecord['doc_type'][] = ['command_reference', 'user_guide', 'application_note', 'release_notes', 'other']

const VENDOR_LABELS: Record<Vendor, string> = {
  synopsys: 'Synopsys',
  cadence: 'Cadence',
  siemens_mentor: 'Siemens / Mentor',
  other: 'Other',
}

const DOC_TYPE_LABELS: Record<DocumentRecord['doc_type'], string> = {
  command_reference: 'Command Reference',
  user_guide: 'User Guide',
  tutorial: 'Tutorial',
  application_note: 'Application Note',
  release_notes: 'Release Notes',
  other: 'Other',
}

export default function DocumentLibrary({ documents, onUpload, onIndex, isBusy }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [metadata, setMetadata] = useState<UploadMetadata>({
    vendor: 'synopsys',
    tool: '',
    version: '',
    doc_type: 'command_reference',
    domain: '',
  })

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    await onUpload(file, metadata)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-slate-100">
      <div className="border-b border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Document Library</h2>
            <p className="mt-1 text-sm text-slate-500">Choose a vendor and upload PDF manuals. Chunking and indexing run automatically after upload.</p>
          </div>
          <button type="button" className="btn-primary" disabled={isBusy} onClick={() => fileRef.current?.click()}>
            Upload PDF
          </button>
        </div>
        <div className="mt-4 grid max-w-3xl gap-3 sm:grid-cols-[220px_1fr_220px]">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-slate-500">Vendor</span>
            <select className="input-field" value={metadata.vendor} onChange={e => setMetadata({ ...metadata, vendor: e.target.value as Vendor })}>
              {VENDORS.map(vendor => <option key={vendor} value={vendor}>{VENDOR_LABELS[vendor]}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-slate-500">Tool optional</span>
            <input className="input-field" value={metadata.tool} onChange={e => setMetadata({ ...metadata, tool: e.target.value })} placeholder="PrimeTime, Innovus, Calibre..." />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase text-slate-500">Document type</span>
            <select className="input-field" value={metadata.doc_type} onChange={e => setMetadata({ ...metadata, doc_type: e.target.value as DocumentRecord['doc_type'] })}>
              {DOC_TYPES.map(type => <option key={type} value={type}>{DOC_TYPE_LABELS[type]}</option>)}
            </select>
          </label>
          <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={handleFileChange} />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-5">
        <table className="w-full min-w-[760px] overflow-hidden rounded-md border border-slate-200 bg-white text-left text-sm shadow-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr className="border-b border-slate-200">
              <th className="py-2 pl-3 pr-3">File</th>
              <th className="py-2 pr-3">Vendor</th>
              <th className="py-2 pr-3">Tool</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Chunks</th>
              <th className="py-2 pr-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.map(doc => (
              <tr key={doc.id} className="text-slate-800">
                <td className="max-w-[280px] truncate py-3 pl-3 pr-3 font-medium text-slate-950" title={doc.file_name}>{doc.file_name}</td>
                <td className="py-3 pr-3">{VENDOR_LABELS[doc.vendor] || doc.vendor}</td>
                <td className="py-3 pr-3">{doc.tool}</td>
                <td className="py-3 pr-3">{DOC_TYPE_LABELS[doc.doc_type] || doc.doc_type}</td>
                <td className="py-3 pr-3">
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                    doc.status === 'indexed' ? 'bg-emerald-100 text-emerald-700' : doc.status === 'error' || doc.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                  }`}>{doc.status}</span>
                </td>
                <td className="py-3 pr-3">{doc.chunk_count || '-'}</td>
                <td className="py-3 pr-3">
                  <button type="button" className="btn-secondary px-3 py-1 text-xs" disabled={isBusy} onClick={() => onIndex(doc.id)}>
                    Re-index
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {documents.length === 0 && <div className="mt-12 text-center text-sm text-slate-500">No documents uploaded.</div>}
      </div>
    </div>
  )
}
