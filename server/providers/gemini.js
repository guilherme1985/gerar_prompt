// Provider Google Gemini — generateContent via HTTP.
// Docs: https://ai.google.dev/api/generate-content

import { ProviderError, readErrorMessage } from "./shared.js";

export const GEMINI_DEFAULT_MODEL = "gemini-2.5-flash";

export async function refineGemini({ apiKey, model, system, prompt }) {
  const chosen = model || GEMINI_DEFAULT_MODEL;
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${encodeURIComponent(chosen)}:generateContent`;

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // Chave via header (evita expô-la na query string / logs de URL).
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    }),
  });

  if (!resp.ok) {
    throw new ProviderError(resp.status, await readErrorMessage(resp));
  }

  const data = await resp.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .map((p) => p.text || "")
    .join("")
    .trim();
}

// Variante em streaming (SSE): chama `onDelta(texto)` a cada pedaço recebido
// e retorna o texto completo acumulado ao final.
export async function refineGeminiStream({ apiKey, model, system, prompt, onDelta }) {
  const chosen = model || GEMINI_DEFAULT_MODEL;
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/` +
    `${encodeURIComponent(chosen)}:streamGenerateContent?alt=sse`;

  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // Chave via header (evita expô-la na query string / logs de URL).
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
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

      if (parsed.error) {
        throw new ProviderError(500, parsed.error?.message || "Erro do provedor Gemini.");
      }

      const parts = parsed?.candidates?.[0]?.content?.parts || [];
      for (const p of parts) {
        if (typeof p.text === "string" && p.text) {
          full += p.text;
          onDelta(p.text);
        }
      }
    }
  }

  return full.trim();
}
