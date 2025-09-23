import axios from "axios";

const DEFAULT_HOST = process.env.OLLAMA_HOST || "http://localhost:11434";

type ChatMessage = { role?: string; content: string };
type OllamaInput = { prompt?: string } | { messages: ChatMessage[] };
type OllamaOptions = { temperature?: number; max_tokens?: number };

export async function callOllama(model: string, input: OllamaInput, opts?: OllamaOptions): Promise<string> {
  const host = process.env.OLLAMA_HOST || DEFAULT_HOST;
  const url = `${host.replace(/\/$/, "")}/api/generate`;

  const payload: any = { model };
  if ((input as any).messages) payload.messages = (input as any).messages;
  else if ((input as any).prompt) payload.prompt = (input as any).prompt;

  if (opts?.temperature !== undefined) payload.temperature = opts.temperature;
  if (opts?.max_tokens !== undefined) payload.max_tokens = opts.max_tokens;

  try {
    const r = await axios.post(url, payload, { responseType: "json", timeout: 60_000 });
    // Handle common response shapes
    if (!r || r.data === undefined) return "";
    const d = r.data;
    if (typeof d === "string") {
      // some Ollama versions stream NDJSON (newline-separated JSON objects).
      const s = d.trim();
      // Detect multiple JSON objects glued together (newline or '}{')
      const looksLikeNdjson = s.includes('\n') || s.includes('}\n{') || /}\s*\{/.test(s);
      if (looksLikeNdjson) {
        const lines = s.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const parts: string[] = [];
        for (const line of lines) {
          try {
            const obj = JSON.parse(line);
            if (obj.response !== undefined) parts.push(String(obj.response));
            else if (obj.text !== undefined) parts.push(String(obj.text));
            else if (obj.output !== undefined) parts.push(typeof obj.output === 'string' ? obj.output : JSON.stringify(obj.output));
            else parts.push(JSON.stringify(obj));
          } catch (e) {
            // not valid JSON line, append raw line
            parts.push(line);
          }
        }
        return parts.join("");
      }
      return s;
    }
    // older/newer Ollama may include .text
    if (d?.text) return d.text;

    // If Ollama returned an array of incremental chunks, try to aggregate
    if (Array.isArray(d)) {
      // common shapes: { text } or { response, done } per chunk
      const parts: string[] = [];
      for (const chunk of d) {
        if (!chunk) continue;
        if (typeof chunk === 'string') { parts.push(chunk); continue; }
        if (chunk.response !== undefined) parts.push(String(chunk.response));
        else if (chunk.text !== undefined) parts.push(String(chunk.text));
        else if (chunk.output !== undefined) parts.push(typeof chunk.output === 'string' ? chunk.output : JSON.stringify(chunk.output));
        else parts.push(JSON.stringify(chunk));
      }
      return parts.join("");
    }

    // Some Ollama versions wrap outputs in an 'output' field
    if (d?.output) return typeof d.output === 'string' ? d.output : JSON.stringify(d.output);
    return JSON.stringify(d);
  } catch (err: any) {
    // Build a clearer error message. err.response.data can be an object; stringify it
    let msgBody = '';
    if (err?.response) {
      try {
        const d = err.response.data;
        msgBody = typeof d === 'string' ? d : JSON.stringify(d);
      } catch (e) {
        try { msgBody = String(err.response.data); } catch (ee) { msgBody = '<unserializable response.data>'; }
      }
      const status = err.response.status ? ` ${err.response.status}` : '';
      msgBody = `${status} ${msgBody}`.trim();
    } else {
      msgBody = err?.message || String(err);
    }
    throw new Error(`Failed to call Ollama at ${url}: ${msgBody}`);
  }
}
