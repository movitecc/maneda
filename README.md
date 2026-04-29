# ManEDA

Windows desktop application for uploading and querying EDA tool user guides (Synopsys, Cadence, Mentor/Siemens) using LLM-powered search.

## Features

- 📤 **Upload PDFs** — Drag-and-drop or file picker for Synopsys, Cadence, and Mentor user guides
- 🔍 **Smart Search** — TF-IDF based local vector search finds relevant sections from your guides
- 🤖 **LLM Q&A** — Ask questions in natural language, get answers with source citations
- 📚 **Multi-vendor** — Auto-detects EDA tool vendor from filename (Synopsys/Cadence/Mentor)
- 💾 **Local-first** — All document processing happens on your machine, only the LLM query goes to API
- 🌙 **Dark Theme** — Professional dark UI designed for engineering workstations

## Tech Stack

- **Electron** — Cross-platform desktop shell
- **React + TypeScript** — Frontend UI
- **Vite** — Fast bundler
- **Tailwind CSS** — Styling
- **pdf-parse** — PDF text extraction
- **TF-IDF** — Local vector embeddings (no cloud dependency for search)

## Quick Start

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# In another terminal, start Electron
npm run electron:dev

# Build for production
npm run build

# Package as Windows .exe
npm run dist
```

## Configuration

On first launch, click ⚙️ Settings to configure your LLM:

| Setting | Default | Description |
|---------|---------|-------------|
| API Endpoint | `https://token-plan-sgp.xiaomimimo.com/v1` | OpenAI-compatible API URL |
| API Key | *(empty)* | Your API key |
| Model | `mimo-v2.5-pro` | Model name |

## Usage

1. Click **📤 Upload PDF** to add EDA user guides
2. Wait for processing (text extraction + indexing)
3. Type your question in the chat input
4. Get answers with source citations (filename + page number)

### Example Questions

- "How do I run DRC in Calibre?"
- "What is the command to set timing constraints in ICC2?"
- "How to create a schematic in Virtuoso?"
- "What are the steps for place and route in Innovus?"

## Supported EDA Tools

| Vendor | Tools |
|--------|-------|
| **Synopsys** | ICC2, Design Compiler, PrimeTime, StarRC, Fusion Compiler |
| **Cadence** | Virtuoso, Innovus, Genus, Spectre, Xcelium |
| **Mentor/Siemens** | Calibre, Questa, ModelSim, HyperLynx |

## Project Structure

```
maneda/
├── electron/
│   ├── main.ts          # Electron main process
│   └── preload.ts       # IPC bridge
├── src/
│   ├── App.tsx          # Main app component
│   ├── components/
│   │   ├── Sidebar.tsx      # Document list panel
│   │   ├── Chat.tsx         # Chat interface
│   │   ├── Settings.tsx     # Settings modal
│   │   └── MessageBubble.tsx # Message display
│   ├── lib/
│   │   ├── embeddings.ts    # TF-IDF embedding engine
│   │   ├── vector-store.ts  # Vector similarity search
│   │   └── llm.ts           # LLM API client
│   └── types.ts
├── package.json
└── README.md
```

## Data Storage

All data is stored locally in the Electron user data directory:
- `documents/` — Uploaded PDF files
- `vector-store.json` — Processed chunks with embeddings
- `settings.json` — API configuration

## License

MIT
