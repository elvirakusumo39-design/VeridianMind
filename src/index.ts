import express, { Request, Response } from "express";
import dotenv from "dotenv";
import { initDb, saveConversation, getConversations } from "./storage";
import { callOllama } from "./ollama";
import { body, validationResult } from "express-validator";
import path from "path";
import { loadPersonas, findPersona, enforceBannedWords } from "./personas";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

initDb();

app.post(
  "/chat",
  body("prompt").optional().isString().isLength({ min: 1 }).withMessage("prompt is required"),
  body("messages").optional().isArray(),
  body("model").optional().isString(),
  body("temperature").optional().isFloat({ min: 0, max: 2 }),
  body("max_tokens").optional().isInt({ min: 1, max: 100000 }),
  async (req: Request, res: Response) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

          const { prompt, messages, model, temperature, max_tokens, persona: personaId } = req.body as {
            prompt?: string;
            messages?: Array<{ role?: string; content: string }>;
            model?: string;
            temperature?: number;
            max_tokens?: number;
            persona?: string;
          };

      if (!prompt && !messages) return res.status(400).json({ error: "either prompt or messages required" });

      try {
  const persona = findPersona(personaId) ?? findPersona('veridianmind');
        // check banned words
        if (persona) {
          const userText = prompt ?? (messages ? messages.map(m => m.content).join(' ') : '');
          const ban = enforceBannedWords(userText, persona);
          if (!ban.ok) return res.status(400).json({ error: 'input contains banned words', banned: ban.banned });
        }

        // Treat empty/whitespace model strings as not provided so we fallback to env/default
        const chosenModel = (typeof model === 'string' && model.trim().length > 0)
          ? model.trim()
          : (process.env.OLLAMA_MODEL ?? "llama2");
        let input: any;
        if (messages) {
          input = { messages: messages.slice() };
          if (persona) input.messages.unshift({ role: 'system', content: persona.systemPrompt });
        } else {
          input = { prompt: persona ? `${persona.systemPrompt}\n\n${prompt!}` : prompt! };
        }

        const response = await callOllama(chosenModel, input, { temperature, max_tokens });

        const id = saveConversation(prompt ?? JSON.stringify(messages), response ?? "");
        res.json({ id, prompt, messages, response });
      } catch (err: any) {
        console.error(err);
        res.status(500).json({ error: err.message || String(err) });
      }
    }
);

app.get("/conversations", (req: Request, res: Response) => {
  const rows = getConversations();
  res.json(rows);
});

app.get('/personas', (req: Request, res: Response) => {
  res.json(loadPersonas());
});

// Expose minimal config to the UI so the client can auto-populate the model input.
app.get('/config', (req: Request, res: Response) => {
  try {
    res.json({ model: process.env.OLLAMA_MODEL ?? 'llama2' });
  } catch (err: any) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/conversations', (req: Request, res: Response) => {
  try {
    // lazy import to avoid cycles
    const { clearConversations } = require('./storage');
    clearConversations();
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: String(err) });
  }
});

// Serve simple UI
app.use(express.static(path.join(__dirname, "../public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
