import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { refineHandler } from "./routes/refine.js";
import { refineStreamHandler } from "./routes/refineStream.js";
import { critiqueHandler } from "./routes/critique.js";
import { getKeysHandler, saveKeyHandler } from "./routes/keys.js";
import {
  listHistoryHandler,
  addHistoryHandler,
  deleteHistoryHandler,
  clearHistoryHandler,
} from "./routes/history.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5002;

const app = express();

// Limite generoso para acomodar prompts longos, mas não ilimitado.
app.use(express.json({ limit: "1mb" }));

// LLM
app.post("/api/refine", refineHandler);
app.post("/api/refine/stream", refineStreamHandler);
app.post("/api/critique", critiqueHandler);

// Chaves de API (status persistido em volume; valor nunca é devolvido)
app.get("/api/keys", getKeysHandler);
app.post("/api/keys", saveKeyHandler);

// Histórico de prompts
app.get("/api/history", listHistoryHandler);
app.post("/api/history", addHistoryHandler);
app.delete("/api/history", clearHistoryHandler);
app.delete("/api/history/:id", deleteHistoryHandler);

// Healthcheck simples
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// Frontend estático
app.use(express.static(path.join(__dirname, "..", "public")));

app.listen(PORT, () => {
  console.log(`gerar_prompt rodando em http://localhost:${PORT}`);
});
