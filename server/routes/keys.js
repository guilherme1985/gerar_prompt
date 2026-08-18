// Rotas de status/gravação das chaves de API.
// GET  /api/keys  → { anthropic:bool, gemini:bool, openrouter:bool }
// POST /api/keys  { provider, apiKey }  → grava (vazio = remover) e devolve o status

import { isValidProvider, setKey, keyStatus } from "../store.js";

export function getKeysHandler(_req, res) {
  res.json(keyStatus());
}

export function saveKeyHandler(req, res) {
  const { provider, apiKey } = req.body || {};
  if (!isValidProvider(provider)) {
    return res.status(400).json({ error: "Provedor inválido." });
  }
  const status = setKey(provider, typeof apiKey === "string" ? apiKey : "");
  res.json(status);
}
