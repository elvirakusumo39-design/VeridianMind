import fs from 'fs';
import path from 'path';

const PERSONA_PATH = path.join(process.cwd(), 'data', 'personas.json');

export type Persona = {
  id: string;
  name: string;
  systemPrompt: string;
  rules: string[];
  bannedWords?: string[];
};

export function loadPersonas(): Persona[] {
  try {
    const txt = fs.readFileSync(PERSONA_PATH, 'utf-8');
    return JSON.parse(txt) as Persona[];
  } catch (err) {
    return [];
  }
}

export function findPersona(id?: string): Persona | undefined {
  if (!id) return undefined;
  return loadPersonas().find(p => p.id === id);
}

export function enforceBannedWords(text: string, persona?: Persona): { ok: boolean; banned?: string[] } {
  const banned = persona?.bannedWords || [];
  const found = banned.filter(w => w && text.toLowerCase().includes(w.toLowerCase()));
  return { ok: found.length === 0, banned: found };
}
