# VeridianMind

AI chat for student insights — repackaged as a learning menu.

## Quick start

1. Copy `.env.example` to `.env` and update `OLLAMA_HOST`, `OLLAMA_MODEL` if needed.
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start the app:
   ```powershell
   npm start
   ```

## Notes
- `data/personas.json` contains persona definitions used as the system prompt.
- `conversations.json` stores chat history locally — it is ignored by `.gitignore` to avoid leaking data.

## Contributing
Feel free to fork and open PRs. Add a license if you plan to permit reuse.
# VeridianMind - Ollama-backed LLM server (TypeScript)

This minimal project shows how to call a local Ollama model from a TypeScript Express server and persist prompts/responses in SQLite.

Prerequisites
- Node.js 18+ installed
- Ollama installed and running locally with a model downloaded (e.g., `ollama list` should show your model)

Windows note: if you installed Ollama to a custom location (you said it's at `C:\Users\K3605ZF\AppData\Local\Programs\Ollama`), you can start Ollama from PowerShell like:

```powershell
# from the Ollama install folder
& 'C:\Users\K3605ZF\AppData\Local\Programs\Ollama\ollama.exe' run <model-name>
```

Quick setup

1. Install deps

```powershell
npm install
```

2. Create a `.env` file (optional) or copy `.env.example`

```
PORT=3000
OLLAMA_MODEL=your-model-name
DB_PATH=./conversations.sqlite
OLLAMA_HOST=http://localhost:11434
```

3. Run in dev

```powershell
npm run dev
```

Endpoints
- POST /chat { prompt, model? } -> calls local Ollama and saves the result
- GET /conversations -> lists saved conversations

Notes
- Assumes Ollama's API is at http://localhost:11434. If your Ollama listens elsewhere, set `OLLAMA_HOST` or update `src/ollama.ts`.
- This is a minimal example; add auth, input validation, and rate limiting for production.
