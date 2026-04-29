# ManEDA

EDA manual assistant for chip engineers. Upload Synopsys/Cadence/Siemens user guides, query with LLM-powered retrieval.

## Tech Stack
- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Desktop**: Electron (Windows .exe packaging)
- **Backend**: Python FastAPI + OpenAI SDK (OpenAI-compatible API)
- **PDF**: PyMuPDF/pdfplumber for parsing
- **Vector Store**: Qdrant/Chroma or local TF-IDF
- **Search**: BM25 + vector hybrid search

## Core Modes
- **Normal Mode**: fast command/option/syntax lookup
- **Deep Research Mode**: complex intent → decomposition → multi-step retrieval → workflow answer

## Scope Selector
- All Tools (default) / Synopsys / Cadence / Siemens-Mentor
- Vendor scope strictly filters documents — no cross-vendor mixing

## Key Commands
- `npm run dev` — start frontend + backend dev server
- `npm run build` — build frontend
- `npm run dist` — package Windows .exe

## Code Standards
- TypeScript strict mode
- Functional React components with hooks
- Source-grounded answers with citations — no hallucinated commands
- API keys masked, never logged

## Spec
Full specification: `docs/MANEDA_SPEC.md`
