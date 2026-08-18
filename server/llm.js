// Despacho compartilhado dos provedores de LLM.
// Resolve a chave (digitada na requisição OU salva no volume) e chama o provedor.

import { refineAnthropic, refineAnthropicStream } from "./providers/anthropic.js";
import { refineGemini, refineGeminiStream } from "./providers/gemini.js";
import { refineOpenRouter, refineOpenRouterStream } from "./providers/openrouter.js";
import { getKey } from "./store.js";

const PROVIDERS = {
  anthropic: refineAnthropic,
  gemini: refineGemini,
  openrouter: refineOpenRouter,
};

const PROVIDERS_STREAM = {
  anthropic: refineAnthropicStream,
  gemini: refineGeminiStream,
  openrouter: refineOpenRouterStream,
};

export const PROVIDER_NAMES = Object.keys(PROVIDERS);

// Erro de validação de entrada (chave/prompt/provedor) — 400 na rota.
export class InputError extends Error {}

// Valida provedor/prompt/chave e resolve a chave efetiva a usar.
// Compartilhado entre `callProvider` e `callProviderStream` para não duplicar as regras.
function resolveInput({ providers, provider, apiKey, prompt }) {
  const fn = providers[provider];
  if (!fn) {
    throw new InputError(`Provedor inválido. Use: ${PROVIDER_NAMES.join(", ")}.`);
  }
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new InputError("Prompt vazio: gere o prompt antes.");
  }

  // Chave digitada tem prioridade; se vazia, cai para a chave salva no volume.
  const typed = typeof apiKey === "string" ? apiKey.trim() : "";
  const key = typed || getKey(provider);
  if (!key) {
    throw new InputError("Sem chave de API: informe uma chave ou salve-a antes.");
  }

  return { fn, key };
}

// Executa uma chamada de LLM. `system` define o comportamento (refinar vs. criticar).
export async function callProvider({ provider, apiKey, model, system, prompt }) {
  const { fn, key } = resolveInput({ providers: PROVIDERS, provider, apiKey, prompt });

  return fn({
    apiKey: key,
    model: typeof model === "string" ? model.trim() : "",
    system,
    prompt,
  });
}

// Executa uma chamada de LLM em streaming, chamando `onDelta(texto)` a cada pedaço
// recebido. Retorna o texto completo acumulado. Validação ocorre antes de qualquer delta.
export async function callProviderStream({ provider, apiKey, model, system, prompt, onDelta }) {
  const { fn, key } = resolveInput({ providers: PROVIDERS_STREAM, provider, apiKey, prompt });

  return fn({
    apiKey: key,
    model: typeof model === "string" ? model.trim() : "",
    system,
    prompt,
    onDelta,
  });
}
