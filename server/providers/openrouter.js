// Provider OpenRouter — API compatível com o formato OpenAI (chat/completions).
// Docs: https://openrouter.ai/docs/api-reference/chat-completion

import { ProviderError, readErrorMessage } from "./shared.js";

export const OPENROUTER_DEFAULT_MODEL = "openai/gpt-4o-mini";

export async function refineOpenRouter({ apiKey, model, system, prompt }) {
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
      // Cabeçalhos opcionais de atribuição recomendados pela OpenRouter.
      "HTTP-Referer": "http://localhost:5002",
      "X-Title": "gerar_prompt",
    },
    body: JSON.stringify({
      model: model || OPENROUTER_DEFAULT_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!resp.ok) {
    throw new ProviderError(resp.status, await readErrorMessage(resp));
  }

  const data = await resp.json();
  return (data?.choices?.[0]?.message?.content || "").trim();
}

// Variante em streaming (SSE): chama `onDelta(texto)` a cada pedaço recebido
// e retorna o texto completo acumulado ao final.
export async function refineOpenRouterStream({ apiKey, model, system, prompt, onDelta }) {
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
      // Cabeçalhos opcionais de atribuição recomendados pela OpenRouter.
      "HTTP-Referer": "http://localhost:5002",
      "X-Title": "gerar_prompt",
    },
    body: JSON.stringify({
      model: model || OPENROUTER_DEFAULT_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      stream: true,
    }),
  });

  if (!resp.ok) {
    throw new ProviderError(resp.status, await readErrorMessage(resp));
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";

    for (const evt of events) {
      const dataLine = evt
        .split("\n")
        .find((line) => line.startsWith("data:"));
      if (!dataLine) continue;

      const raw = dataLine.slice("data:".length).trim();
      if (!raw) continue;

      // Sinal de fim de stream — não é JSON.
      if (raw === "[DONE]") continue;

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new ProviderError(500, parsed.error?.message || "Erro do provedor OpenRouter.");
      }

      const delta = parsed?.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta) {
        full += delta;
        onDelta(delta);
      }
    }
  }

  return full.trim();
}
