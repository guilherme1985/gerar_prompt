// Presets de camadas — conjuntos prontos para preencher o formulário rapidamente.
// Cada preset possui exatamente as 8 chaves usadas em coletarCamadas() (app.js).

export const PRESETS = [
  {
    id: "jogo-aaa-threejs",
    nome: "Jogo AAA (ThreeJS)",
    camadas: {
      objetivo: "um jogo de tiro em primeira pessoa no nível dos Call of Duty mais recentes",
      qualidade: "qualidade AAA / o jogo Call of Duty original",
      tecnologia: "ThreeJS",
      validacao: "comparar texturas, física e fluidez de movimento com o original",
      subagentes: "um subagente para texturas, um para física, um para áudio e um para IA dos inimigos",
      extras: "use o ultracode; priorize desempenho em 60fps",
      usarLoop: true,
      maxLoops: null,
    },
  },
  {
    id: "app-web",
    nome: "App web",
    camadas: {
      objetivo: "um aplicativo web de gestão de tarefas com times e prazos",
      qualidade: "qualidade de produto SaaS moderno, no nível do Linear ou Notion",
      tecnologia: "React + TypeScript + Node",
      validacao: "checar responsividade, acessibilidade e consistência visual",
      subagentes: "um subagente para frontend, um para backend e um para testes end-to-end",
      extras: "siga o design system existente; priorize usabilidade",
      usarLoop: true,
      maxLoops: null,
    },
  },
  {
    id: "api-rest",
    nome: "API REST",
    camadas: {
      objetivo: "uma API REST para gerenciamento de pedidos de um e-commerce",
      qualidade: "qualidade de produção, no nível de APIs de empresas como Stripe",
      tecnologia: "Node.js + Express + PostgreSQL",
      validacao: "checar cobertura de testes, contratos de resposta e tratamento de erros",
      subagentes: "um subagente para rotas, um para persistência e um para testes de integração",
      extras: "documente os endpoints e valide entradas com schemas",
      usarLoop: false,
      maxLoops: null,
    },
  },
];
