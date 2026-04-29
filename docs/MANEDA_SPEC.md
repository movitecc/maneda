# MANEDA_SPEC.md

## 1. Product Summary

**Maneda** is an internal EDA manual assistant for chip engineers.

It helps engineers query EDA vendor user guides and command references without manually opening large PDFs. Maneda supports two user-facing modes:

1. **Normal Mode**: fast command / option / syntax lookup.
2. **Deep Research Mode**: complex engineering intent understanding, problem decomposition, multi-step retrieval, and workflow-level answers.

Maneda also supports four document scopes:

1. **All Tools** — default; search across all uploaded EDA vendor manuals.
2. **Synopsys** — only search Synopsys documents.
3. **Cadence** — only search Cadence documents.
4. **Siemens / Mentor** — only search Siemens EDA / Mentor documents.

Maneda should not expose too many modes. Keep the product simple:

```text
Mode  = Normal / Deep Research
Scope = All Tools / Synopsys / Cadence / Siemens-Mentor
LLM   = Provider + Model
```

Final release target:

```text
Development: npm run dev for local debugging
Release: Windows installable .exe after feature verification
Runtime: local desktop application, no required public server
```

---

## 2. Core Product Philosophy

### 2.1 What Maneda should be

Maneda should be:

- A fast EDA command lookup system.
- A source-grounded assistant for vendor manuals.
- A tool that understands EDA workflows and can suggest command sequences.
- A simple UI that engineers can use frequently during daily work.

### 2.2 What Maneda should not be

Maneda should not be:

- A generic chatbot.
- A complex multi-agent platform in the MVP.
- A system with too many user-facing modes.
- A system that mixes commands from different vendors without warning.
- A system that gives uncited or hallucinated EDA commands.

---

## 3. User Personas

### 3.1 Primary User

**Chip engineer / EDA user**

Typical pain points:

- Needs to query command usage from large PDF user guides.
- Knows the task but does not know the exact command.
- Needs to compare similar commands or options.
- Needs reliable answers with source references.
- Wants to avoid manually searching PDF manuals.

### 3.2 Secondary User

**CAD / Methodology engineer**

Typical needs:

- Upload vendor manuals.
- Maintain document metadata.
- Configure LLM provider/model.
- Validate answer quality.
- Build internal methodology layers later.

---

## 4. MVP Scope

### 4.1 Included in MVP

MVP must include:

1. Document upload.
2. Vendor/tool metadata assignment.
3. PDF parsing and chunking.
4. Vector search.
5. Keyword search or simple full-text search.
6. Rerank or relevance sorting.
7. Normal Mode.
8. Deep Research Mode.
9. Scope selector with horizontal buttons.
10. Simple LLM provider/model selection.
11. Source-grounded answers with document/page/section references.
12. Basic document library page.
13. Development workflow with `npm run dev`.
14. Windows desktop packaging into an installable `.exe`.

### 4.2 Not included in MVP

Do not implement in the first version:

- Complex LLM routing.
- Credential pools.
- Provider fallback.
- OAuth model login.
- Cost-based routing.
- Latency-based routing.
- Multi-user permission system unless required.
- Vendor command mapping as a separate mode.
- Script execution.
- Automatic interaction with EDA tools.
- Agent tool-use loop beyond retrieval and answer generation.

---

## 5. UI Requirements

## 5.1 Main Query Page

The main query page should have three areas:

```text
Mode:   [ Normal ] [ Deep Research ]

Scope:  [ All Tools ] [ Synopsys ] [ Cadence ] [ Siemens / Mentor ]

Input:  Ask Maneda...
```

Default state:

```text
Mode:  Normal
Scope: All Tools
```

### 5.1.1 Mode Selector

Use horizontal buttons or segmented control:

```text
[ Normal ] [ Deep Research ]
```

Rules:

- `Normal` is default.
- Selected mode is highlighted.
- Changing mode does not clear the input box.

### 5.1.2 Scope Selector

Use horizontal buttons:

```text
[ All Tools ] [ Synopsys ] [ Cadence ] [ Siemens / Mentor ]
```

Rules:

- `All Tools` is default.
- Selected scope is highlighted.
- Changing scope does not clear the input box.
- If there is already a query in the input box, the UI may either:
  - automatically re-run the query, or
  - show a `Search again` button.
- Scope must be sent to backend with every query.

### 5.1.3 Query Input

Placeholder examples:

For All Tools:

```text
Ask across all uploaded EDA manuals...
```

For Synopsys:

```text
Ask within Synopsys manuals...
```

For Cadence:

```text
Ask within Cadence manuals...
```

For Siemens / Mentor:

```text
Ask within Siemens EDA / Mentor manuals...
```

### 5.1.4 Answer Header

Every answer must show the current mode and scope:

```text
Mode: Normal
Scope: All Tools
```

If the answer is generated from matched documents, also show matched source coverage:

```text
Matched Vendors: Synopsys, Cadence
Matched Tools: PrimeTime, Tempus
```

---

## 5.2 Document Library Page

The document library page should show all indexed documents.

Suggested columns:

| Field | Description |
|---|---|
| Vendor | Synopsys / Cadence / Siemens EDA / Mentor |
| Tool | PrimeTime / Innovus / Calibre / etc. |
| Version | Tool or document version |
| Document Type | User Guide / Command Reference / App Note |
| Domain | STA / PnR / DRC / LVS / Simulation / DFT |
| File Name | Original uploaded file name |
| Status | Uploaded / Parsing / Indexed / Failed |
| Pages | Number of pages |
| Upload Time | Timestamp |
| Actions | View / Re-index / Delete |

### 5.2.1 Upload Flow

When a user uploads a document, Maneda should collect or infer:

```text
Vendor
Tool
Version
Document Type
Domain
```

If automatic detection is uncertain, ask the user to confirm.

Example:

```text
Detected metadata:
Vendor: Synopsys
Tool: PrimeTime
Version: R-2022.03
Document Type: Command Reference
Domain: STA

Please confirm or edit before indexing.
```

---

## 5.3 LLM Settings Page

Keep the LLM settings simple.

### 5.3.1 MVP LLM UI

```text
LLM Provider: [ DeepSeek ▼ ]
Model:        [ deepseek-chat ▼ ]
API Key:      [ ******** ]

[Test Connection]
[Save]
```

### 5.3.2 Optional Mode-Specific Model Setting

This can be added if needed, but avoid overcomplication in the first version.

```text
Normal Mode:
Provider: [ DeepSeek ▼ ]
Model:    [ deepseek-chat ▼ ]

Deep Research Mode:
Provider: [ Qwen ▼ ]
Model:    [ qwen-max ▼ ]
```

### 5.3.3 Provider List

MVP providers should use OpenAI-compatible API where possible.

Preconfigured providers:

```text
OpenAI
DeepSeek
Qwen / DashScope
Kimi / Moonshot
GLM / Z.ai
MiniMax
OpenRouter
Ollama / Local
Custom OpenAI-compatible
```

### 5.3.4 Do Not Implement in MVP

Do not implement:

```text
Provider routing
Fallback providers
Credential pools
OAuth
Cost routing
Latency routing
Native Anthropic adapter
Native Gemini adapter
Native Bedrock adapter
```

---

## 5.4 Development and Release Workflow

Maneda will be developed and debugged locally first, then packaged as a Windows installable application after the core functions are verified.

### 5.4.1 Development Workflow

Development must use this command as the primary debug entry:

```bash
npm run dev
```

Expected behavior:

- Start the frontend development server.
- Start or connect to the local backend service.
- Enable hot reload for UI changes.
- Print backend and frontend logs to the terminal.
- Use local development configuration, not production packaging paths.

Recommended scripts:

```json
{
  "scripts": {
    "dev": "concurrently \"npm run dev:frontend\" \"npm run dev:backend\"",
    "dev:frontend": "vite --host 127.0.0.1",
    "dev:backend": "python -m backend.app.main",
    "build": "npm run build:frontend",
    "build:frontend": "vite build",
    "package:win": "electron-builder --win",
    "dist": "npm run build && npm run package:win"
  }
}
```

The exact tools may change, but `npm run dev` must remain the main development command.

### 5.4.2 Release Workflow

Final release should generate a Windows installer:

```text
Maneda Setup x.y.z.exe
```

Release rules:

- Only package after Normal Mode, Deep Research Mode, document upload, indexing, and LLM settings are verified.
- The Windows installer should install Maneda as a desktop application.
- The app should not require users to manually start a backend service.
- The app should preserve user documents, indexes, config, and logs across upgrades.
- The app should support uninstall without deleting user data unless the user explicitly chooses data cleanup.

### 5.4.3 Desktop Runtime Recommendation

Preferred architecture for Windows release:

```text
Electron / Tauri desktop shell
  ↓
React UI
  ↓
Local backend process or embedded local API
  ↓
Local document store + vector index + config
  ↓
External LLM API only when answering queries
```

For MVP, Electron is acceptable because it works naturally with `npm run dev` and Windows `.exe` packaging. Tauri is also acceptable if the team wants a smaller installer, but do not let packaging complexity slow down the first working version.

### 5.4.4 Local Data Paths

In development, data can be stored under the project workspace:

```text
./data/uploads/
./data/indexes/
./data/config/
./data/logs/
```

In packaged Windows release, store user data under the Windows application data directory:

```text
%APPDATA%/Maneda/uploads/
%APPDATA%/Maneda/indexes/
%APPDATA%/Maneda/config/
%APPDATA%/Maneda/logs/
```

Do not store uploaded manuals or vector indexes inside the application installation directory, because that directory may be read-only and may be replaced during upgrades.

### 5.4.5 Packaging Requirements

Windows packaging must include or manage:

- Frontend static assets.
- Desktop shell.
- Backend runtime or backend executable.
- PDF parsing dependencies.
- Vector index/storage dependencies.
- Default provider/model configuration.
- A first-run setup flow for API key input.

If Python FastAPI is used for the backend, package it in one of these ways:

1. Bundle Python backend with PyInstaller and launch it as a local child process from Electron.
2. Replace FastAPI with a Node.js backend if keeping the app single-runtime is more important.
3. Use a local HTTP API during development and an embedded backend process in production.

MVP should choose the simplest reliable option.

### 5.4.6 Production Startup Behavior

When the installed Windows app starts:

1. Load config from `%APPDATA%/Maneda/config/`.
2. Start the local backend if required.
3. Check whether vector indexes exist.
4. Show the main query page.
5. If no LLM API key is configured, guide the user to LLM Settings.
6. If no documents are indexed, guide the user to Document Library upload.

### 5.4.7 Logging

Development logs:

```text
Terminal output from npm run dev
```

Production logs:

```text
%APPDATA%/Maneda/logs/maneda.log
```

Logs must not contain API keys or full confidential document content.

---

## 6. Core Concepts

## 6.1 Mode

```ts
type QueryMode = "normal" | "deep_research";
```

### Normal Mode

Use for:

- Exact command lookup.
- Option explanation.
- Syntax query.
- Example query.
- Related command query.

Example queries:

```text
report_timing 怎么用？
set_false_path 的 -through 是什么意思？
get_cells -hierarchical 有什么作用？
dbGet top.insts.name 是什么意思？
```

### Deep Research Mode

Use for:

- Complex natural-language engineering intent.
- Workflow-level questions.
- Multi-command answers.
- Problem decomposition.
- Script template suggestions.

Example queries:

```text
我想找出所有 hold violation path，并导出 endpoint、slack、cell list，应该怎么做？
我想检查 clock tree 有没有异常，用哪些命令？
我想 debug power domain connectivity，需要查哪些 report？
```

---

## 6.2 Scope

```ts
type SearchScope =
  | "all_tools"
  | "synopsys"
  | "cadence"
  | "siemens_mentor";
```

### Scope Rules

| Scope | Retrieval Range |
|---|---|
| `all_tools` | Search all uploaded EDA documents |
| `synopsys` | Search only Synopsys documents |
| `cadence` | Search only Cadence documents |
| `siemens_mentor` | Search only Siemens EDA / Mentor documents |

### Scope-to-filter mapping

```ts
const scopeToFilter = {
  all_tools: {},
  synopsys: { vendor: "Synopsys" },
  cadence: { vendor: "Cadence" },
  siemens_mentor: { vendor: "Siemens EDA / Mentor" },
};
```

### Important rule

If scope is vendor-specific, do not mix in other vendors' commands, syntax, or examples.

For example:

```text
Scope = Cadence
```

Then answers must not include Synopsys commands unless explicitly stated as unavailable and the user asks for cross-vendor comparison.

---

## 6.3 LLM Provider

Keep this simple.

```ts
type LLMProvider =
  | "openai"
  | "deepseek"
  | "qwen"
  | "kimi"
  | "glm"
  | "minimax"
  | "openrouter"
  | "ollama"
  | "custom_openai_compatible";
```

Minimum LLM config:

```yaml
llm:
  provider: deepseek
  model: deepseek-chat
  api_key_env: DEEPSEEK_API_KEY
  base_url: https://api.deepseek.com/v1
```

---

## 7. Data Model

## 7.1 Document

```ts
type Vendor = "Synopsys" | "Cadence" | "Siemens EDA / Mentor" | "Other";

type Document = {
  id: string;
  vendor: Vendor;
  tool: string;
  version?: string;
  doc_type: "User Guide" | "Command Reference" | "Application Note" | "Release Notes" | "Other";
  domain?: "STA" | "PnR" | "DRC" | "LVS" | "Simulation" | "DFT" | "Formal" | "Power" | "Other";
  title: string;
  file_name: string;
  file_path: string;
  page_count?: number;
  status: "uploaded" | "parsing" | "indexed" | "failed";
  created_at: string;
  updated_at: string;
};
```

---

## 7.2 Chunk

Each chunk must preserve source metadata.

```ts
type Chunk = {
  id: string;
  document_id: string;

  vendor: Vendor;
  tool: string;
  version?: string;
  doc_type?: string;
  domain?: string;

  page_start?: number;
  page_end?: number;
  section_title?: string;
  command?: string;
  option?: string;

  chunk_type:
    | "command_syntax"
    | "command_description"
    | "option_table"
    | "example"
    | "note"
    | "workflow"
    | "concept"
    | "unknown";

  text: string;
  embedding?: number[];
  created_at: string;
};
```

---

## 7.3 Query Request

```ts
type QueryRequest = {
  mode: QueryMode;
  scope: SearchScope;
  query: string;
  top_k?: number;
};
```

---

## 7.4 Query Response

```ts
type SourceReference = {
  document_id: string;
  document_title: string;
  vendor: Vendor;
  tool: string;
  version?: string;
  page_start?: number;
  page_end?: number;
  section_title?: string;
  chunk_id: string;
};

type QueryResponse = {
  mode: QueryMode;
  scope: SearchScope;
  answer: string;
  confidence: "high" | "medium" | "low";
  matched_vendors: string[];
  matched_tools: string[];
  sources: SourceReference[];
};
```

---

## 8. Ingestion Pipeline

## 8.1 Overview

```text
Upload PDF
  ↓
Metadata detection / user confirmation
  ↓
PDF parsing
  ↓
Section-aware chunking
  ↓
Command/option/example extraction
  ↓
Embedding generation
  ↓
Store chunks + metadata + embeddings
  ↓
Build keyword index
```

---

## 8.2 PDF Parsing

Requirements:

- Extract text by page.
- Preserve page number.
- Preserve section headings when possible.
- Preserve command syntax blocks.
- Preserve option tables when possible.
- Preserve examples as code blocks when possible.

Avoid OCR unless necessary.

---

## 8.3 Chunking Strategy

Do not use only fixed-size chunks.

Preferred chunk hierarchy:

```text
Document
  Chapter
    Section
      Command
        Syntax
        Description
        Options
        Examples
        Notes
```

Chunking rules:

1. Keep command syntax with command description.
2. Keep option table rows together when possible.
3. Keep example scripts intact.
4. Keep warnings/notes with nearby command section.
5. Each chunk should have metadata:
   - vendor
   - tool
   - version
   - doc_type
   - page_start
   - page_end
   - section_title
   - command if detected
   - option if detected
   - chunk_type

---

## 8.4 Command Extraction

For command reference PDFs, try to extract command cards.

Command card shape:

```json
{
  "command": "report_timing",
  "vendor": "Synopsys",
  "tool": "PrimeTime",
  "version": "R-2022.03",
  "purpose": "Report timing paths",
  "syntax": "report_timing [options]",
  "common_options": ["-from", "-to", "-through", "-delay_type", "-max_paths"],
  "examples": [],
  "source_refs": [
    {
      "document_id": "doc_xxx",
      "page_start": 123,
      "page_end": 126,
      "section_title": "report_timing"
    }
  ]
}
```

This is useful but does not have to be perfect in MVP.

---

## 9. Retrieval Design

## 9.1 Normal Mode Retrieval

Normal Mode should be fast and precise.

Pipeline:

```text
User Query
  ↓
Normalize query
  ↓
Apply scope filter
  ↓
Keyword search + vector search
  ↓
Merge results
  ↓
Rerank / sort by relevance
  ↓
Build compact context
  ↓
Generate answer with citations
```

### Query normalization examples

```text
"report timing" → may match "report_timing"
"set false path" → may match "set_false_path"
"-through option" → option query
```

### Normal Mode Top-K

Suggested:

```text
keyword_top_k = 10
vector_top_k  = 10
final_top_k   = 5
```

---

## 9.2 Deep Research Retrieval

Deep Research should understand intent and perform multi-step retrieval.

Pipeline:

```text
User Query
  ↓
Understand goal
  ↓
Decompose into sub-questions
  ↓
Generate sub-queries
  ↓
Apply scope filter
  ↓
Retrieve for each sub-query
  ↓
Group evidence by vendor/tool/command
  ↓
Synthesize workflow answer
  ↓
Cite sources
  ↓
Return confidence
```

Example decomposition:

User query:

```text
我想找出所有 hold violation path，并导出 endpoint、slack、cell list，应该怎么做？
```

Sub-questions:

```text
1. How to report or get hold violation timing paths?
2. How to access endpoint/startpoint/slack attributes?
3. How to iterate over timing path objects?
4. How to extract cells/pins/nets on each timing path?
5. How to write or redirect output to a file?
```

---

## 9.3 All Tools Retrieval

All Tools must not let one vendor dominate results.

Preferred approach:

```text
For each vendor:
  retrieve top_k_per_vendor
Merge results
Group by vendor/tool
Rerank within each group
Generate grouped answer
```

Example:

```text
Synopsys top 5
Cadence top 5
Siemens / Mentor top 5
```

If query matches multiple vendors, answer must be grouped by vendor/tool.

---

## 9.4 Vendor-Specific Retrieval

If scope is vendor-specific, apply strict metadata filter.

Example:

```text
scope = cadence
filter = { vendor: "Cadence" }
```

Rules:

- Do not retrieve other vendors.
- Do not answer from other vendors.
- If no reliable result found, say so and suggest switching to All Tools.

---

## 10. Answer Generation

## 10.1 General Rules

All answers must:

1. Be grounded in retrieved context.
2. Include sources.
3. Avoid inventing commands.
4. Mention uncertainty when evidence is weak.
5. Respect selected scope.
6. Avoid mixing vendor syntax.

---

## 10.2 Confidence

Every answer should include confidence:

```text
Confidence: High / Medium / Low
```

Suggested rules:

### High

Use when:

- Exact command section found.
- Syntax found.
- Option description or example found.
- Source references are strong.

### Medium

Use when:

- Related documentation found.
- Some details require inference.
- No complete example found.

### Low

Use when:

- No exact command match.
- Only adjacent concepts found.
- Answer is mostly inferred.
- User should manually verify.

---

## 10.3 Normal Mode Answer Template

Use this format:

```markdown
### Answer

**Command:** `<command>`

**Scope:** `<vendor/tool/version if available>`

**Purpose:**  
...

**Syntax:**  
```tcl
...
```

**Common Options:**

| Option | Meaning | Example |
|---|---|---|
| `-from` | ... | ... |
| `-to` | ... | ... |

**Example:**

```tcl
...
```

**Notes / Pitfalls:**

- ...

**Confidence:** High / Medium / Low

**Sources:**

- `<document title>`, `<section>`, page `<page>`
```

If command is found in multiple vendors under All Tools:

```markdown
### Found in multiple tools

I found similar matches in:

| Vendor | Tool | Command | Confidence |
|---|---|---|---|
| Synopsys | PrimeTime | `report_timing` | High |
| Cadence | Tempus | `report_timing` | High |

Please select a vendor scope or review the grouped comparison below.
```

---

## 10.4 Deep Research Answer Template

Use this format:

```markdown
### Understanding

You want to: ...

### Problem Decomposition

1. ...
2. ...
3. ...

### Recommended Command Flow

| Step | Command / Concept | Purpose |
|---|---|---|
| 1 | `...` | ... |
| 2 | `...` | ... |

### Suggested Workflow

1. ...
2. ...
3. ...

### Script Template

```tcl
# Example only. Verify in your tool/version before production use.
...
```

### Notes / Risks

- ...
- ...

### Confidence

Medium

### Sources

- `<document title>`, `<section>`, page `<page>`
```

---

## 11. LLM Integration

## 11.1 Simplified Requirement

Maneda should only support:

```text
Select provider
Select model
Set API key
Set base URL
Call through OpenAI-compatible API
```

No complex adapter system in MVP.

---

## 11.2 Provider Map

Backend should contain a provider map like this:

```ts
const PROVIDERS = {
  openai: {
    label: "OpenAI",
    base_url: "https://api.openai.com/v1",
    api_key_env: "OPENAI_API_KEY",
    models: ["gpt-4.1", "gpt-4.1-mini", "gpt-4o", "gpt-4o-mini"],
  },

  deepseek: {
    label: "DeepSeek",
    base_url: "https://api.deepseek.com/v1",
    api_key_env: "DEEPSEEK_API_KEY",
    models: ["deepseek-chat", "deepseek-reasoner"],
  },

  qwen: {
    label: "Qwen / DashScope",
    base_url: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    api_key_env: "DASHSCOPE_API_KEY",
    models: ["qwen-plus", "qwen-max", "qwen-turbo"],
  },

  kimi: {
    label: "Kimi / Moonshot",
    base_url: "https://api.moonshot.cn/v1",
    api_key_env: "MOONSHOT_API_KEY",
    models: ["moonshot-v1-8k", "moonshot-v1-32k", "moonshot-v1-128k"],
  },

  glm: {
    label: "GLM / Z.ai",
    base_url: "https://open.bigmodel.cn/api/paas/v4",
    api_key_env: "GLM_API_KEY",
    models: ["glm-4-plus", "glm-4-air"],
  },

  minimax: {
    label: "MiniMax",
    base_url: "https://api.minimax.chat/v1",
    api_key_env: "MINIMAX_API_KEY",
    models: ["MiniMax-Text-01"],
  },

  openrouter: {
    label: "OpenRouter",
    base_url: "https://openrouter.ai/api/v1",
    api_key_env: "OPENROUTER_API_KEY",
    models: [
      "openai/gpt-4.1",
      "anthropic/claude-sonnet-4.5",
      "google/gemini-2.5-pro",
      "deepseek/deepseek-chat"
    ],
  },

  ollama: {
    label: "Ollama / Local",
    base_url: "http://localhost:11434/v1",
    api_key_env: "",
    models: ["qwen2.5-coder:32b", "deepseek-r1:32b", "llama3.1:8b"],
  },

  custom: {
    label: "Custom OpenAI-compatible",
    base_url: "",
    api_key_env: "CUSTOM_API_KEY",
    models: [],
  },
};
```

Note: model names may change over time. Make this list editable in config.

---

## 11.3 LLM Config

Minimum config:

```yaml
llm:
  provider: deepseek
  model: deepseek-chat
  api_key_env: DEEPSEEK_API_KEY
  base_url: https://api.deepseek.com/v1
```

Optional mode-specific config:

```yaml
llm:
  normal:
    provider: deepseek
    model: deepseek-chat
    api_key_env: DEEPSEEK_API_KEY
    base_url: https://api.deepseek.com/v1

  deep_research:
    provider: qwen
    model: qwen-max
    api_key_env: DASHSCOPE_API_KEY
    base_url: https://dashscope.aliyuncs.com/compatible-mode/v1
```

---

## 11.4 LLM Call

Use OpenAI SDK compatible interface:

```python
from openai import OpenAI

client = OpenAI(
    api_key=api_key or "EMPTY",
    base_url=base_url,
)

response = client.chat.completions.create(
    model=model,
    messages=messages,
    temperature=0.1,
    max_tokens=max_tokens,
)
```

---

## 12. Backend API

## 12.1 Query API

```http
POST /api/query
```

Request:

```json
{
  "mode": "normal",
  "scope": "all_tools",
  "query": "report_timing 怎么用？",
  "top_k": 5
}
```

Response:

```json
{
  "mode": "normal",
  "scope": "all_tools",
  "answer": "...",
  "confidence": "high",
  "matched_vendors": ["Synopsys", "Cadence"],
  "matched_tools": ["PrimeTime", "Tempus"],
  "sources": [
    {
      "document_id": "doc_123",
      "document_title": "PrimeTime Command Reference",
      "vendor": "Synopsys",
      "tool": "PrimeTime",
      "version": "R-2022.03",
      "page_start": 123,
      "page_end": 126,
      "section_title": "report_timing",
      "chunk_id": "chunk_456"
    }
  ]
}
```

---

## 12.2 Upload Document API

```http
POST /api/documents/upload
```

Form data:

```text
file: PDF
vendor: Synopsys
tool: PrimeTime
version: R-2022.03
doc_type: Command Reference
domain: STA
```

Response:

```json
{
  "document_id": "doc_123",
  "status": "uploaded"
}
```

---

## 12.3 Index Document API

```http
POST /api/documents/{document_id}/index
```

Response:

```json
{
  "document_id": "doc_123",
  "status": "indexing"
}
```

---

## 12.4 List Documents API

```http
GET /api/documents
```

Response:

```json
{
  "documents": [
    {
      "id": "doc_123",
      "vendor": "Synopsys",
      "tool": "PrimeTime",
      "version": "R-2022.03",
      "doc_type": "Command Reference",
      "domain": "STA",
      "title": "PrimeTime Command Reference",
      "file_name": "pt_cmd_ref.pdf",
      "status": "indexed",
      "page_count": 800
    }
  ]
}
```

---

## 12.5 LLM Config API

```http
GET /api/settings/llm
POST /api/settings/llm
POST /api/settings/llm/test
```

Test request:

```json
{
  "provider": "deepseek",
  "model": "deepseek-chat",
  "base_url": "https://api.deepseek.com/v1",
  "api_key": "sk-xxx"
}
```

Test response:

```json
{
  "ok": true,
  "message": "Connection successful"
}
```

---

## 13. Prompt Templates

## 13.1 Normal Mode System Prompt

```text
You are Maneda, an EDA command manual assistant for chip engineers.

Your task is to answer the user's question using only the retrieved EDA manual context.

Rules:
1. Respect the selected scope.
2. Do not mix vendor syntax.
3. Do not invent commands, options, or examples.
4. If the context is insufficient, say that the current documents do not contain enough evidence.
5. Prefer concise, engineering-style answers.
6. Always include command purpose, syntax, common options, example, notes, confidence, and sources when available.
7. If the same command appears in multiple vendors under All Tools, group the answer by vendor/tool.
```

---

## 13.2 Deep Research System Prompt

```text
You are Maneda, an EDA workflow research assistant for chip engineers.

Your task is to understand complex EDA engineering intent, decompose it into sub-questions, retrieve evidence from vendor manuals, and synthesize a source-grounded workflow answer.

Rules:
1. Respect the selected scope.
2. Do not mix vendor syntax unless the scope is All Tools and you clearly group by vendor/tool.
3. Do not invent unsupported commands.
4. Show problem decomposition.
5. Provide recommended command flow.
6. Provide script templates only when supported by retrieved context.
7. Mark scripts as examples that must be verified in the user's actual tool/version.
8. Include confidence and sources.
9. If evidence is weak, clearly say what is uncertain.
```

---

## 13.3 Context Format

When passing retrieved chunks to the LLM, format them like this:

```text
[Source 1]
Vendor: Synopsys
Tool: PrimeTime
Version: R-2022.03
Document: PrimeTime Command Reference
Section: report_timing
Pages: 123-126
Chunk Type: command_syntax

Content:
...
```

---

## 14. Source Grounding Rules

### 14.1 Required Source Fields

Every source shown in answer should include:

```text
Document title
Vendor
Tool
Version if available
Section title
Page number
```

### 14.2 Citation Behavior

For MVP, citation can be shown as source list at the end.

Example:

```markdown
### Sources

1. PrimeTime Command Reference, Synopsys, PrimeTime R-2022.03, section `report_timing`, pages 123-126.
2. PrimeTime User Guide, Synopsys, PrimeTime R-2022.03, section `Timing Path Reports`, pages 88-91.
```

### 14.3 No-source Behavior

If no reliable source is found:

```markdown
I could not find a reliable answer in the currently selected document scope.

Current scope: Cadence

You can:
1. Try All Tools.
2. Upload the relevant Cadence document.
3. Check whether the document metadata is correct.
```

---

## 15. Safety and Reliability

## 15.1 Hallucination Prevention

The answer generator must follow these rules:

- If command is not found in retrieved chunks, do not claim it exists.
- If option is not found in retrieved chunks, do not describe it as official.
- If script is partially inferred, label it as a template and ask the user to verify.
- If answer is based on related concepts rather than exact command docs, set confidence to Medium or Low.

---

## 15.2 Vendor Mixing Prevention

Bad behavior:

```text
User selects Cadence.
Assistant answers with Synopsys PrimeTime command syntax.
```

Required behavior:

```text
Current Cadence scope does not contain a reliable match for this query.
Try All Tools or upload the relevant Cadence document.
```

---

## 15.3 API Key Handling

Requirements:

- Do not log API keys.
- Store API keys in environment variables or encrypted secret storage.
- Mask keys in UI.
- Never return API keys from backend API.
- `Test Connection` should not persist the key unless user clicks save.

---

## 16. Suggested Technology Stack

This is a recommended stack, not mandatory.

### Frontend / Desktop Shell

```text
React / Vite or Next.js
TypeScript
Tailwind CSS
Electron or Tauri for Windows desktop packaging
```

For MVP, prefer React + Vite + Electron if the priority is fast iteration and simple Windows `.exe` packaging.

### Backend

```text
Python FastAPI
OpenAI Python SDK for OpenAI-compatible providers
PyMuPDF or pdfplumber for PDF parsing
SQLite/PostgreSQL for metadata
Qdrant/Chroma/pgvector for vector search
BM25/full-text search for keyword search
```

### Storage

```text
Development:
  data/uploads/
  data/parsed_text/
  data/vector_store/
  data/config.yaml
  data/.env

Windows release:
  %APPDATA%/Maneda/uploads/
  %APPDATA%/Maneda/parsed_text/
  %APPDATA%/Maneda/vector_store/
  %APPDATA%/Maneda/config/config.yaml
  %APPDATA%/Maneda/config/.env
```

---

## 17. Suggested Project Structure

```text
maneda/
  package.json
  electron/
    main.ts
    preload.ts
    builder.config.ts

  frontend/
    app/
    components/
      ModeSelector.tsx
      ScopeSelector.tsx
      QueryBox.tsx
      AnswerView.tsx
      SourceList.tsx
      DocumentLibrary.tsx
      LLMSettings.tsx

  backend/
    app/
      main.py

      api/
        query.py
        documents.py
        settings.py

      core/
        config.py
        logging.py

      ingestion/
        pdf_parser.py
        chunker.py
        metadata_detector.py
        command_extractor.py
        indexer.py

      retrieval/
        keyword_search.py
        vector_search.py
        hybrid_search.py
        reranker.py
        scope_filter.py

      llm/
        provider_map.py
        openai_compatible.py
        prompts.py

      models/
        document.py
        chunk.py
        query.py
        settings.py

      storage/
        db.py
        vector_store.py
        file_store.py

  docs/
    MANEDA_SPEC.md

  config/
    config.yaml.example
    .env.example

  data/
    uploads/
    indexes/
    logs/
```

---

## 18. Implementation Roadmap

## 18.1 Phase 1: Basic UI and Config

Build:

- Main query page.
- Mode horizontal buttons.
- Scope horizontal buttons.
- LLM settings page.
- Document library page skeleton.

Acceptance:

- User can switch mode and scope.
- Default mode is Normal.
- Default scope is All Tools.
- User can save provider/model/api key config.

---

## 18.2 Phase 2: Document Upload and Indexing

Build:

- PDF upload.
- Metadata input.
- PDF parsing.
- Chunking.
- Embedding.
- Vector index.
- Document library status.

Acceptance:

- User can upload a Synopsys/Cadence/Siemens manual.
- Document appears in library.
- Chunks preserve vendor/tool/page metadata.
- Query backend can retrieve chunks by scope.

---

## 18.3 Phase 3: Normal Mode

Build:

- Query API.
- Scope filter.
- Keyword + vector retrieval.
- Normal Mode answer prompt.
- Source list.

Acceptance:

- Query `report_timing 怎么用？` returns relevant command info if docs exist.
- Vendor-specific scope only returns matching vendor documents.
- Answer includes source pages.
- If not found, answer says not found rather than hallucinating.

---

## 18.4 Phase 4: Deep Research Mode

Build:

- Query decomposition.
- Multi-query retrieval.
- Evidence grouping.
- Workflow answer prompt.
- Confidence output.

Acceptance:

- Query with complex goal returns decomposition and workflow.
- Answer groups results by vendor when scope is All Tools.
- Answer does not mix syntax across vendors.
- Sources are included.

---

## 18.5 Phase 5: Quality Improvements

Build:

- Better command extraction.
- Better option table handling.
- Better reranking.
- Query history.
- Evaluation dataset.

Acceptance:

- Top common commands can be answered accurately.
- Normal Mode is fast.
- Deep Research produces useful step-by-step answers.

---

## 18.6 Phase 6: Windows Packaging

Build:

- Electron/Tauri desktop shell.
- `npm run dev` development startup.
- `npm run dist` or `npm run package:win` release startup.
- Windows installer `.exe`.
- Production config/data path under `%APPDATA%/Maneda`.
- App startup checks for LLM key and indexed documents.

Acceptance:

- Developer can run `npm run dev` to debug the full app locally.
- Developer can generate a Windows installer after features are verified.
- Installed app can start from Windows without manually starting backend commands.
- Uploaded manuals and indexes persist after app restart.
- API keys are masked and are not logged.

---

## 19. Evaluation Requirements

Create a small evaluation set.

### 19.1 Normal Mode Eval

At least 50 questions:

```text
command usage
option meaning
syntax
examples
related commands
```

Metrics:

```text
Command accuracy
Option accuracy
Source accuracy
No hallucination rate
Latency
```

### 19.2 Deep Research Eval

At least 30 questions:

```text
timing debug
clock checking
constraint checking
power intent checking
DRC/LVS debug
simulation debug
```

Metrics:

```text
Problem decomposition quality
Relevant command coverage
Workflow usefulness
Source grounding
Vendor isolation
```

---

## 20. Acceptance Criteria

MVP is acceptable when:

1. User can upload vendor manuals.
2. User can query in Normal Mode.
3. User can query in Deep Research Mode.
4. User can switch scopes using horizontal buttons.
5. All Tools is default.
6. Vendor scopes are strictly respected.
7. LLM provider/model can be configured simply.
8. Answers include sources.
9. System avoids unsupported command hallucinations.
10. UI remains simple and fast.
11. Developer can debug with `npm run dev`.
12. Final release can be packaged as a Windows installable `.exe`.
13. Installed app can run locally without requiring the user to manually start backend services.

---

## 21. Final Product Rule

The whole design should follow this principle:

```text
Mode decides answer depth.
Scope decides document boundary.
LLM decides generation model.
```

Do not complicate the MVP beyond this.

