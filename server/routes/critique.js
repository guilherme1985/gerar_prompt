// Rota POST /api/critique — o subagente "crítico" avalia o prompt de forma rígida.
// Reutiliza o despacho de LLM com um system diferente.

import { callProvider } from "../llm.js";
import { respondError } from "./refine.js";

const SYSTEM = [
  "Você é um subagente CRÍTICO e VALIDADOR extremamente rigoroso no estilo da técnica GAUNTLET LOOP.",
  "Avalie o prompt recebido (que será usado para orientar um agente de código a construir um projeto).",
  "Seja implacável: só elogie o que realmente merece.",
  "Responda EXATAMENTE neste formato, em português:",
  "NOTA: <0 a 10>",
  "VEREDITO: <APROVADO ou REPROVAR>",
  "LACUNAS:",
  "- <cada lacuna concreta, uma por linha; o que falta para o prompt ficar impecável>",
  "Aprove (APROVADO) apenas se estiver genuinamente impressionado (nota >= 9).",
].join(" ");

export async function critiqueHandler(req, res) {
  const { provider, apiKey, model, prompt } = req.body || {};
  try {
    const critique = await callProvider({ provider, apiKey, model, system: SYSTEM, prompt });
    if (!critique) {
      return res.status(502).json({ error: "O provedor retornou uma resposta vazia." });
    }
    return res.json({ critique });
  } catch (err) {
    return respondError(res, err, "avaliar");
  }
}
