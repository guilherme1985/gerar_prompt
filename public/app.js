import { montarPrompt } from "./gauntlet.js";
import { PRESETS } from "./presets.js";

const $ = (id) => document.getElementById(id);

const DEFAULT_MODELS = {
  anthropic: "claude-opus-4-8",
  gemini: "gemini-2.5-flash",
  openrouter: "openai/gpt-4o-mini",
};

let promptAtual = "";
let keyStatus = { anthropic: false, gemini: false, openrouter: false };

/* ---------- utilidades ---------- */

let toastTimer;
function toast(msg, erro = false) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.toggle("err", erro);
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

async function api(url, options) {
  const resp = await fetch(url, options);
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(data.error || "Falha na requisição.");
  return data;
}

function provider() {
  return $("provider").value;
}

/* ---------- geração ---------- */

function coletarCamadas() {
  return {
    objetivo: $("objetivo").value,
    qualidade: $("qualidade").value,
    tecnologia: $("tecnologia").value,
    validacao: $("validacao").value,
    subagentes: $("subagentes").value,
    extras: $("extras").value,
    usarLoop: $("usarLoop").checked,
    maxLoops: $("maxLoops").value,
  };
}

/* ---------- presets ---------- */

function aplicarPreset(id) {
  const preset = PRESETS.find((p) => p.id === id);
  if (!preset) return;
  const { camadas } = preset;
  $("objetivo").value = camadas.objetivo;
  $("qualidade").value = camadas.qualidade;
  $("tecnologia").value = camadas.tecnologia;
  $("validacao").value = camadas.validacao;
  $("subagentes").value = camadas.subagentes;
  $("extras").value = camadas.extras;
  $("usarLoop").checked = camadas.usarLoop;
  $("maxLoops").value = camadas.maxLoops ?? "";
  toast(`Preset aplicado: ${preset.nome}`);
}

function renderizarPresets() {
  const row = $("presetsRow");
  for (const preset of PRESETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-btn";
    btn.textContent = preset.nome;
    btn.addEventListener("click", () => aplicarPreset(preset.id));
    row.appendChild(btn);
  }
}

function atualizarContadorTokens() {
  const el = $("tokenCount");
  const n = promptAtual ? Math.ceil(promptAtual.length / 4) : 0;
  if (!n) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = `~${n} tokens (estimativa)`;
}

function mostrarSaida(texto) {
  promptAtual = texto;
  const saida = $("saida");
  saida.textContent = texto;
  saida.classList.remove("empty");
  $("btnCopiar").disabled = false;
  $("btnRefinar").disabled = false;
  $("btnAvaliar").disabled = false;
  atualizarContadorTokens();
}

async function salvarHistorico(kind) {
  if (!promptAtual) return;
  try {
    await api("/api/history", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, provider: provider(), prompt: promptAtual }),
    });
    carregarHistorico();
  } catch {
    /* histórico é secundário — não interrompe o fluxo principal */
  }
}

$("btnGerar").addEventListener("click", () => {
  const camadas = coletarCamadas();
  if (!camadas.objetivo.trim()) {
    toast("Informe ao menos o objetivo do projeto.", true);
    return;
  }
  mostrarSaida(montarPrompt(camadas));
  toast("Prompt gerado.");
  salvarHistorico("gerado");
});

$("btnCopiar").addEventListener("click", async () => {
  if (!promptAtual) return;
  try {
    await navigator.clipboard.writeText(promptAtual);
    toast("Copiado para a área de transferência.");
  } catch {
    toast("Não foi possível copiar.", true);
  }
});

// Limpa apenas os campos das camadas (não afeta o prompt gerado nem o histórico).
$("btnLimparForm").addEventListener("click", () => {
  for (const id of ["objetivo", "qualidade", "tecnologia", "validacao", "subagentes", "extras", "maxLoops"]) {
    $(id).value = "";
  }
  $("usarLoop").checked = true;
  $("objetivo").focus();
  toast("Formulário limpo.");
});

/* ---------- chaves ---------- */

function atualizarModelHint() {
  $("modelHint").textContent = `padrão: ${DEFAULT_MODELS[provider()]}`;
}

function atualizarBadgeChave() {
  const salva = !!keyStatus[provider()];
  $("keyBadge").hidden = !salva;
  $("btnRemoverChave").hidden = !salva;
  $("apiKey").placeholder = salva
    ? "chave salva — digite para substituir"
    : "cole a chave do provedor selecionado";
}

async function carregarStatusChaves() {
  try {
    keyStatus = await api("/api/keys");
  } catch {
    /* mantém default */
  }
  atualizarBadgeChave();
}

$("provider").addEventListener("change", () => {
  atualizarModelHint();
  atualizarBadgeChave();
});

$("btnSalvarChave").addEventListener("click", async () => {
  const apiKey = $("apiKey").value.trim();
  if (!apiKey) {
    toast("Digite a chave para salvar.", true);
    return;
  }
  try {
    keyStatus = await api("/api/keys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: provider(), apiKey }),
    });
    $("apiKey").value = "";
    atualizarBadgeChave();
    toast("Chave salva.");
  } catch (err) {
    toast(err.message, true);
  }
});

$("btnRemoverChave").addEventListener("click", async () => {
  try {
    keyStatus = await api("/api/keys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: provider(), apiKey: "" }),
    });
    atualizarBadgeChave();
    toast("Chave removida.");
  } catch (err) {
    toast(err.message, true);
  }
});

/* ---------- refino / crítico ---------- */

function payloadIA() {
  return {
    provider: provider(),
    apiKey: $("apiKey").value.trim(), // vazio => backend usa a chave salva
    model: $("model").value.trim(),
    prompt: promptAtual,
  };
}

async function comBotao(btn, rotuloOcupado, fn) {
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = rotuloOcupado;
  try {
    await fn();
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
}

// Processa um bloco de evento SSE (linhas "event:" e "data:" separadas por \n\n).
function parseBlocoSSE(bloco) {
  let evento = "message";
  let dados = "";
  for (const linha of bloco.split("\n")) {
    if (linha.startsWith("event:")) evento = linha.slice(6).trim();
    else if (linha.startsWith("data:")) dados = linha.slice(5).trim();
  }
  return { evento, dados };
}

$("btnRefinar").addEventListener("click", () => {
  if (!promptAtual) return toast("Gere o prompt antes de refinar.", true);
  comBotao($("btnRefinar"), "refinando...", async () => {
    const resp = await fetch("/api/refine/stream", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payloadIA()),
    });

    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(data.error || "Falha na requisição.");
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let acumulado = "";
    let concluido = false;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let idx;
      while ((idx = buffer.indexOf("\n\n")) !== -1) {
        const bloco = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        if (!bloco.trim()) continue;

        const { evento, dados } = parseBlocoSSE(bloco);
        if (evento === "error") {
          const { error } = JSON.parse(dados || "{}");
          throw new Error(error || "Falha ao refinar.");
        }
        if (evento === "done") {
          concluido = true;
          break;
        }
        const { delta } = JSON.parse(dados || "{}");
        if (delta) {
          acumulado += delta;
          mostrarSaida(acumulado);
        }
      }
      if (concluido) break;
    }

    toast("Prompt refinado pela IA.");
    salvarHistorico("refinado");
  });
});

$("btnAvaliar").addEventListener("click", () => {
  if (!promptAtual) return toast("Gere o prompt antes de avaliar.", true);
  comBotao($("btnAvaliar"), "avaliando...", async () => {
    const { critique } = await api("/api/critique", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payloadIA()),
    });
    const el = $("critica");
    el.textContent = critique;
    el.classList.remove("empty");
    toast("Avaliação do crítico concluída.");
  });
});

/* ---------- histórico ---------- */

function fmtData(iso) {
  try {
    return new Date(iso).toLocaleString("pt-BR");
  } catch {
    return iso;
  }
}

async function carregarHistorico() {
  let itens = [];
  try {
    itens = await api("/api/history");
  } catch {
    return;
  }
  const box = $("historico");
  if (!itens.length) {
    box.innerHTML = '<div class="hist-empty">Nenhum prompt salvo ainda.</div>';
    return;
  }
  box.innerHTML = "";
  for (const it of itens) {
    const card = document.createElement("div");
    card.className = "hist-item";

    const meta = document.createElement("div");
    meta.className = "hist-meta";
    const tag = `<span class="pill ${it.kind}">${it.kind}</span>`;
    const prov = it.provider ? ` · ${it.provider}` : "";
    meta.innerHTML = `${tag}<span class="hist-date">${fmtData(it.createdAt)}${prov}</span>`;

    const prev = document.createElement("div");
    prev.className = "hist-prev";
    prev.textContent = it.prompt;

    const acoes = document.createElement("div");
    acoes.className = "btn-row";
    acoes.innerHTML =
      '<button class="btn btn-sm act-abrir">abrir</button>' +
      '<button class="btn btn-sm act-copiar">copiar</button>' +
      '<button class="btn btn-sm act-excluir">excluir</button>';

    acoes.querySelector(".act-abrir").addEventListener("click", () => {
      mostrarSaida(it.prompt);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast("Prompt carregado do histórico.");
    });
    acoes.querySelector(".act-copiar").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(it.prompt);
        toast("Copiado.");
      } catch {
        toast("Não foi possível copiar.", true);
      }
    });
    acoes.querySelector(".act-excluir").addEventListener("click", async () => {
      try {
        await api(`/api/history/${it.id}`, { method: "DELETE" });
        carregarHistorico();
        toast("Item removido.");
      } catch (err) {
        toast(err.message, true);
      }
    });

    card.append(meta, prev, acoes);
    box.appendChild(card);
  }
}

$("btnRecarregarHist").addEventListener("click", carregarHistorico);

// Limpar histórico com confirmação inline em dois cliques (sem dialog nativo).
let confirmarLimparTimer;
$("btnLimparHist").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (btn.dataset.confirmar !== "1") {
    btn.dataset.confirmar = "1";
    btn.textContent = "confirmar?";
    btn.classList.add("btn-danger");
    clearTimeout(confirmarLimparTimer);
    confirmarLimparTimer = setTimeout(() => {
      btn.dataset.confirmar = "";
      btn.textContent = "limpar histórico";
      btn.classList.remove("btn-danger");
    }, 4000);
    return;
  }
  clearTimeout(confirmarLimparTimer);
  btn.dataset.confirmar = "";
  btn.textContent = "limpar histórico";
  btn.classList.remove("btn-danger");
  try {
    await api("/api/history", { method: "DELETE" });
    carregarHistorico();
    toast("Histórico limpo.");
  } catch (err) {
    toast(err.message, true);
  }
});

/* ---------- init ---------- */

renderizarPresets();
atualizarModelHint();
carregarStatusChaves();
carregarHistorico();
