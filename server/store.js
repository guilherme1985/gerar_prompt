// Armazenamento persistente das chaves de API (em volume Docker via DATA_DIR).
// O valor da chave nunca é exposto pela API — apenas o status (salva ou não).

import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const KEYS_FILE = path.join(DATA_DIR, "keys.json");
const PROVIDERS = ["anthropic", "gemini", "openrouter"];

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readAll() {
  try {
    return JSON.parse(fs.readFileSync(KEYS_FILE, "utf8")) || {};
  } catch {
    return {};
  }
}

function writeAll(obj) {
  ensureDir();
  // Permissões restritas: conteúdo sensível.
  fs.writeFileSync(KEYS_FILE, JSON.stringify(obj, null, 2), { mode: 0o600 });
}

export function isValidProvider(provider) {
  return PROVIDERS.includes(provider);
}

// Retorna a chave salva de um provedor (ou "" se não houver).
export function getKey(provider) {
  const all = readAll();
  const v = all[provider];
  return typeof v === "string" ? v : "";
}

// Salva a chave (string vazia = remover).
export function setKey(provider, key) {
  const all = readAll();
  if (key && key.trim()) {
    all[provider] = key.trim();
  } else {
    delete all[provider];
  }
  writeAll(all);
  return keyStatus();
}

// Booleanos por provedor — nunca devolve o valor da chave.
export function keyStatus() {
  const all = readAll();
  return Object.fromEntries(
    PROVIDERS.map((p) => [p, Boolean(all[p] && String(all[p]).trim())])
  );
}
