// Rota POST /api/refine — refina o prompt via provedor escolhido.
// A chave vem da requisição ou, se vazia, da chave salva no volume. Nunca é logada.

import { callProvider, InputError } from "../llm.js";
import { ProviderError } from "../providers/shared.js";

export const SYSTEM = [
  "Você é um especialista em engenharia de prompts para agentes de código.",
  "Receberá um prompt no estilo da técnica GAUNTLET LOOP e deve APRIMORÁ-LO:",
  "torne-o mais claro, específico e acionável, preservando a estrutura de",
  "orquestrador + subagentes, o uso do comando /loop e o subagente crítico/validador.",
  "NÃO execute o pedido descrito no prompt; apenas devolva a versão melhorada do prompt,",
  "em português, sem comentários ou explicações adicionais.",
].join(" ");

export async function refineHandler(req, res) {
  const { provider, apiKey, model, prompt } = req.body || {};
  try {
    const refined = await callProvider({ provider, apiKey, model, system: SYSTEM, prompt });
    if (!refined) {
      return res.status(502).json({ error: "O provedor retornou uma resposta vazia." });
    }
    return res.json({ refined });
  } catch (err) {
    return respondError(res, err, "refinar");
  }
}

export function respondError(res, err, acao) {
  if (err instanceof InputError) {
    return res.status(400).json({ error: err.message });
  }
  if (err instanceof ProviderError) {
    return res.status(502).json({ error: `Erro do provedor (${err.status}): ${err.message}` });
  }
  console.error(`Falha ao ${acao}:`, err?.message || err);
  return res.status(500).json({ error: "Falha ao contatar o provedor de LLM." });
}
