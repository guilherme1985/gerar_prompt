// Provider Anthropic (Claude) — Messages API via HTTP.
// Docs: https://api.anthropic.com/v1/messages

import { ProviderError, readErrorMessage } from "./shared.js";

export const ANTHROPIC_DEFAULT_MODEL = "claude-opus-4-8";

export async function refineAnthropic({ apiKey, model, system, prompt }) {
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: model || ANTHROPIC_DEFAULT_MODEL,
      max_tokens: 4096,
      system,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!resp.ok) {
    throw new ProviderError(resp.status, await readErrorMessage(resp));
  }

  const data = await resp.json();
  return (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

// Variante em streaming (SSE): chama `onDelta(texto)` a cada pedaço recebido
// e retorna o texto completo acumulado ao final.
export async function refineAnthropicStream({ apiKey, model, system, prompt, onDelta }) {
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: model || ANTHROPIC_DEFAULT_MODEL,
      max_tokens: 4096,
      system,
      messages: [{ role: "user", content: prompt }],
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

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }

      if (parsed.type === "error") {
        throw new ProviderError(500, parsed.error?.message || "Erro do provedor Anthropic.");
      }

      if (
        parsed.type === "content_block_delta" &&
        parsed.delta?.type === "text_delta" &&
        typeof parsed.delta.text === "string"
      ) {
        full += parsed.delta.text;
        onDelta(parsed.delta.text);
      }
    }
  }

  return full.trim();
}
