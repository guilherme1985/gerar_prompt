// Utilidades compartilhadas entre os providers de LLM.

export class ProviderError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
  }
}

// Extrai uma mensagem de erro legível de uma resposta HTTP sem vazar a chave.
export async function readErrorMessage(resp, fallbackPath) {
  try {
    const data = await resp.json();
    // Cada provedor aninha a mensagem em lugares diferentes.
    return (
      fallbackPath?.(data) ||
      data?.error?.message ||
      data?.message ||
      JSON.stringify(data)
    );
  } catch {
    return `HTTP ${resp.status}`;
  }
}
