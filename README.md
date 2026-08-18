# gerar_prompt

Site **local, executável via Docker**, que gera prompts para criação de projetos usando a
técnica **GAUNTLET LOOP**. Você informa as camadas do projeto (objetivo, referência de
qualidade, tecnologia, estratégia de subagentes, critério de validação, etc.) e o site monta um
prompt no estilo GAUNTLET LOOP — com orquestrador, subagentes por item, uso do comando `/loop`
e um subagente crítico que só aprova quando estiver impressionado. Opcionalmente, o prompt pode
ser **refinado** ou **avaliado por um crítico** via LLM, e todo prompt gerado/refinado fica no
**histórico**.

## A técnica GAUNTLET LOOP

Instrui um agente orquestrador a:

1. Distribuir subagentes, cada um responsável por um item individual da entrega.
2. Usar o comando `/loop` em cada item até atingir qualidade máxima.
3. Manter um subagente crítico/validador separado, que só aprova quando estiver impressionado
   (comparação lado a lado quando aplicável).
4. Não parar até que todos os subagentes estejam completamente satisfeitos.

## Como rodar (Docker)

```bash
docker compose up --build
```

Depois acesse **http://localhost:5002**.

Para rodar sem Docker (requer Node ≥ 20):

```bash
npm install
npm start
```

Os dados persistentes (chaves e histórico) ficam em `DATA_DIR` (padrão `/data` no container,
mapeado para o volume `gerar-prompt-data`; `./data` fora do Docker).

## Como usar

1. Preencha as **camadas** do projeto (ao menos o objetivo). Você pode aplicar um **preset**,
   definir o **máximo de loops por item** (0/vazio = sem limite) e usar **limpar formulário**.
2. Clique em **gerar prompt** — o texto GAUNTLET LOOP é montado no navegador (sem custo). O card
   "prompt gerado" mostra o texto, o botão **copiar** e uma **estimativa de tokens**.
3. Clique em **copiar** para levar o prompt para onde quiser.
4. (Opcional) Escolha o provedor, informe/salve a chave e use **refinar com ia** (versão
   aprimorada, exibida **token a token** via streaming) ou **avaliar (crítico)** (nota + lacunas
   + veredito).
5. O **histórico** lista os prompts gerados/refinados — reabra, copie ou exclua.

## IA: refino e crítico

Suporta três provedores:

| Provedor            | Modelo padrão            | Onde obter a chave                 |
| ------------------- | ------------------------ | ---------------------------------- |
| Anthropic (Claude)  | `claude-opus-4-8`        | https://console.anthropic.com      |
| Google Gemini       | `gemini-2.5-flash`       | https://aistudio.google.com/apikey |
| OpenRouter          | `openai/gpt-4o-mini`     | https://openrouter.ai/keys         |

A **chave de API é informada na interface** e **salva num volume do Docker**, sobrevivendo ao
reinício do container. Por segurança, o valor da chave **nunca volta ao navegador**: a UI mostra
apenas o status "chave salva ✓". Deixe o campo vazio para usar a chave já salva; digite para
substituí-la. O campo de modelo é opcional (em branco, usa o padrão da tabela).

> Nota de segurança: por ser uma ferramenta **local/pessoal**, as chaves são gravadas em texto
> puro no volume (arquivo `keys.json`, permissão `600`). Não exponha este serviço na internet.

## Persistência

- **Chaves**: `${DATA_DIR}/keys.json` — status exposto via `GET /api/keys` (apenas booleanos).
- **Histórico**: `${DATA_DIR}/history.json` — últimos 100 prompts.

Ambos vivem no volume `gerar-prompt-data`, então sobrevivem a `docker compose restart`.

## Endpoints

| Método | Rota                 | Descrição                                        |
| ------ | -------------------- | ------------------------------------------------ |
| POST   | `/api/refine`        | Refina o prompt via LLM (resposta completa)      |
| POST   | `/api/refine/stream` | Refina via LLM em streaming (SSE, token a token) |
| POST   | `/api/critique`      | Avaliação rígida do prompt (subagente crítico)   |
| GET    | `/api/keys`          | Status das chaves salvas (booleanos)             |
| POST   | `/api/keys`          | Salva/remove a chave de um provedor              |
| GET    | `/api/history`       | Lista o histórico                                |
| POST   | `/api/history`       | Adiciona ao histórico                            |
| DELETE | `/api/history`       | Limpa todo o histórico                           |
| DELETE | `/api/history/:id`   | Remove um item do histórico                      |

## Agents (fluxo GAUNTLET)

Em `.claude/agents/` há três subagentes do Claude Code que materializam o fluxo do `projeto.txt`:

- **orquestrador-gauntlet** — quebra a necessidade em fatias com critérios de aceite e coordena o
  ciclo `/loop`.
- **desenvolvedor-gauntlet** — implementa cada fatia.
- **validador-gauntlet** — crítico rígido; só aprova quando impressionado.

## Estrutura

```
gerar_prompt/
├── Dockerfile · docker-compose.yml · package.json
├── server/
│   ├── index.js              # Express: rotas de API + estáticos
│   ├── llm.js                # despacho de provedor + resolução de chave (digitada/salva)
│   ├── store.js              # persistência das chaves (volume)
│   ├── history.js            # persistência do histórico (volume)
│   ├── routes/               # refine, critique, keys, history
│   └── providers/            # anthropic, gemini, openrouter, shared
├── public/
│   ├── index.html · styles.css
│   ├── gauntlet.js           # montagem do prompt (client-side)
│   └── app.js                # UI: gerar, copiar, chaves, refinar, avaliar, histórico
└── .claude/agents/           # orquestrador / desenvolvedor / validador (GAUNTLET)
```

---

## ☕ Apoie o projeto

Se este projeto te ajudou, considere me pagar um café!

[![Buy Me A Coffee](https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&emoji=☕&slug=guilhermeromero&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff)](https://buymeacoffee.com/guilhermeromero)
