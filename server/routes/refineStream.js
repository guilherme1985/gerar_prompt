// Rota POST /api/refine/stream — refina o prompt via provedor escolhido, em streaming (SSE).
// A chave vem da requisição ou, se vazia, da chave salva no volume. Nunca é logada.

import { callProviderStream, InputError } from "../llm.js";
import { ProviderError } from "../providers/shared.js";
import { respondError, SYSTEM } from "./refine.js";

export async function refineStreamHandler(req, res) {
  const { provider, apiKey, model, prompt } = req.body || {};

  // Só setamos os headers de SSE quando o primeiro delta chega: assim, erros de
  // validação ou do provedor ocorridos ANTES do stream ainda viram JSON tradicional.
  let streamIniciado = false;

  try {
    const refined = await callProviderStream({
      provider,
      apiKey,
      model,
      system: SYSTEM,
      prompt,
      onDelta: (delta) => {
        if (!streamIniciado) {
          streamIniciado = true;
          res.status(200);
          res.setHeader("Content-Type", "text/event-stream");
          res.setHeader("Cache-Control", "no-cache");
          res.setHeader("Connection", "keep-alive");
          res.flushHeaders();
        }
        res.write(`data: ${JSON.stringify({ delta })}\n\n`);
      },
    });

    if (!streamIniciado) {
      // Provedor retornou sem enviar nenhum delta (resposta vazia).
      return res.status(502).json({ error: "O provedor retornou uma resposta vazia." });
    }

    if (!refined) {
      res.write(
        `event: error\ndata: ${JSON.stringify({ error: "O provedor retornou uma resposta vazia." })}\n\n`
      );
      return res.end();
    }

    res.write("event: done\ndata: {}\n\n");
    return res.end();
  } catch (err) {
    if (streamIniciado) {
      const msg = mensagemAmigavel(err);
      res.write(`event: error\ndata: ${JSON.stringify({ error: msg })}\n\n`);
      return res.end();
    }
    return respondError(res, err, "refinar");
  }
}

// Mesma lógica de mensagens amigáveis de `respondError`, adaptada para eventos SSE.
function mensagemAmigavel(err) {
  if (err instanceof InputError) {
    return err.message;
  }
  if (err instanceof ProviderError) {
    return `Erro do provedor (${err.status}): ${err.message}`;
  }
  console.error("Falha ao refinar (stream):", err?.message || err);
  return "Falha ao contatar o provedor de LLM.";
}
