import fs from "fs";
import path from "path";

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), "conversations.json");

type Conversation = { id: number; prompt: string; response: string; created_at: string };

function readAll(): Conversation[] {
  try {
    const txt = fs.readFileSync(DB_PATH, "utf-8");
    return JSON.parse(txt) as Conversation[];
  } catch (err) {
    return [];
  }
}

function writeAll(rows: Conversation[]) {
  fs.writeFileSync(DB_PATH, JSON.stringify(rows, null, 2), "utf-8");
}

export function initDb() {
  // ensure file exists
  if (!fs.existsSync(DB_PATH)) writeAll([]);
}

export function saveConversation(prompt: string, response: string) {
  const rows = readAll();
  const id = rows.length ? rows[rows.length - 1].id + 1 : 1;
  const conv: Conversation = { id, prompt, response, created_at: new Date().toISOString() };
  rows.push(conv);
  writeAll(rows);
  return id;
}

export function getConversations() {
  const rows = readAll();
  return rows.slice().reverse();
}

export function clearConversations() {
  writeAll([]);
}
