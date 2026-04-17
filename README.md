# Code Sage

Code Sage is an **AI codebase explainer**. Connect a GitHub repository or upload a ZIP, then explore:

- **File/folder explanations** (project summary panel)
- **High-level architecture overview**
- **Chat with the codebase** using retrieval-augmented generation (RAG)
- **File explorer + code viewer**

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and the **OpenAI API**.

## Features

- **Repo input**
  - Paste a GitHub repo URL (backend clones it)
  - Upload a ZIP of a repo (backend extracts it)
- **Indexing**
  - Recursively scans the repo
  - Ignores irrelevant folders: `node_modules`, `.git`, `dist`, `build`, `.next`
  - Chunks files into manageable text blocks
  - Generates embeddings and stores them in a **pluggable in-memory vector store**
- **AI**
  - Project summary generation
  - RAG chat: retrieves relevant chunks and answers with context
- **UI**
  - Left: file tree
  - Center: code viewer
  - Right: AI summary
  - Bottom: chat panel

## Tech stack

- **Frontend**: Next.js 16 (App Router), React, Tailwind
- **Backend**: Next.js Route Handlers (`src/app/api/**`)
- **AI**: OpenAI API (embeddings + chat)
- **Vector store**: in-memory (clean interface to swap to SQLite/Pinecone later)

## Quickstart (local)

### 1) Install

```bash
cd "code-sage"
npm install
```

### 2) Configure environment variables

Create `.env.local`:

```bash
OPENAI_API_KEY=your_key_here
```

### 3) Run

```bash
npm run dev
```

Open `http://localhost:3000`.

## How to use

1. Paste a GitHub URL **or** upload a ZIP.
2. Click **Analyze repo**.
3. After indexing:
   - Browse the **File tree**
   - Click a file to view it in the **Code viewer**
   - Click **Generate project summary** to get an overview + important files
   - Ask questions in **Chat** (RAG over your codebase)

## API routes

- `POST /api/repo/ingest`
  - **GitHub URL**
    - Content-Type: `application/json`
    - Body: `{ "githubUrl": "https://github.com/user/repo" }`
  - **ZIP upload**
    - Content-Type: `multipart/form-data`
    - Field: `file` (`.zip`)
  - Returns: `{ repoId, name }`

- `GET /api/repo/:id/tree`
  - Returns a recursive file/folder tree

- `GET /api/repo/:id/file?path=...`
  - Returns `{ path, content }`

- `GET /api/repo/:id/summary`
  - Returns `{ summary }` (requires `OPENAI_API_KEY`)

- `POST /api/chat`
  - Body: `{ "repoId": "...", "question": "..." }`
  - Returns: `{ answer, context: [...] }`

## Data/storage model (important for deployment)

- Repositories are cloned/extracted to `data/repos/<repoId>/`.
- Embeddings are stored in an **in-memory vector store** (process memory).

This means:
- If the server restarts, you’ll keep the files on disk (if `data/` persists), but you’ll need to **re-index** to repopulate the in-memory embeddings.
- For “real” production usage, swap the vector store to SQLite/pgvector/Pinecone and store repo metadata persistently.

## Contributing

Issues and PRs are welcome. Please include:
- repro steps
- expected vs actual behavior
- logs (redact secrets)

## License

Code Sage is licensed under the MIT License.