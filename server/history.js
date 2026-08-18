// Histórico de prompts gerados/refinados, persistido em volume (DATA_DIR).

import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");
const MAX_ITEMS = 100;

function read() {
  try {
    const data = JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function write(items) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(items, null, 2));
}

export function list() {
  return read();
}

export function add({ kind, provider, prompt }) {
  const text = typeof prompt === "string" ? prompt.trim() : "";
  if (!text) return null;

  const items = read();
  // Dedup: ignora se idêntico ao item mais recente.
  if (items[0] && items[0].prompt === text) return items[0];

  const item = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    kind: kind === "refinado" ? "refinado" : "gerado",
    provider: provider || null,
    prompt: text,
  };
  items.unshift(item);
  write(items.slice(0, MAX_ITEMS));
  return item;
}

export function remove(id) {
  const items = read();
  const next = items.filter((i) => i.id !== id);
  write(next);
  return next.length !== items.length;
}

// Apaga todo o histórico.
export function clear() {
  write([]);
  return true;
}
