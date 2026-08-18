// Rotas do histórico de prompts.
// GET    /api/history      → lista (mais recentes primeiro)
// POST   /api/history      { kind, provider?, prompt } → salva e devolve o item
// DELETE /api/history/:id  → remove

import { list, add, remove, clear } from "../history.js";

export function listHistoryHandler(_req, res) {
  res.json(list());
}

export function addHistoryHandler(req, res) {
  const { kind, provider, prompt } = req.body || {};
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "Prompt vazio." });
  }
  const item = add({ kind, provider, prompt });
  res.json(item);
}

export function deleteHistoryHandler(req, res) {
  const ok = remove(req.params.id);
  if (!ok) return res.status(404).json({ error: "Item não encontrado." });
  res.json({ ok: true });
}

export function clearHistoryHandler(_req, res) {
  clear();
  res.json({ ok: true });
}
