// Montagem do prompt no estilo GAUNTLET LOOP a partir das camadas informadas.
// Função pura: recebe as camadas e devolve a string do prompt.

export function montarPrompt(c) {
  const objetivo = (c.objetivo || "").trim();
  const qualidade = (c.qualidade || "").trim();
  const tecnologia = (c.tecnologia || "").trim();
  const subagentes = (c.subagentes || "").trim();
  const validacao = (c.validacao || "").trim();
  const extras = (c.extras || "").trim();
  const usarLoop = !!c.usarLoop;
  // Máximo de iterações do /loop por item (0/vazio/inválido = sem limite).
  const maxLoops = parseInt(c.maxLoops, 10);
  const temLimite = usarLoop && Number.isFinite(maxLoops) && maxLoops > 0;

  const partes = [];

  // 1. Objetivo + referência de qualidade
  let abertura = `Quero que você construa ${objetivo || "[descreva o projeto]"}.`;
  if (qualidade) {
    abertura += ` Ele deve ser absolutamente perfeito, no nível de ${qualidade}, com cada detalhe feito com o máximo de qualidade — de ponta a ponta, em tudo que você possa imaginar.`;
  } else {
    abertura += ` Ele deve ser absolutamente perfeito, com cada detalhe feito com o máximo de qualidade.`;
  }
  partes.push(abertura);

  // 2. Distribuição de subagentes + /loop
  let dist =
    "Distribua os subagentes e faça com que cada um cuide de um item individualmente, para que o resultado seja absolutamente perfeito.";
  if (subagentes) {
    dist += ` ${subagentes}`;
  }
  if (usarLoop) {
    dist +=
      " Use o comando /loop em cada item e mantenha um subagente separado verificando-o continuamente.";
    if (temLimite) {
      dist += ` Execute no máximo ${maxLoops} iterações do /loop por item.`;
    }
  }
  partes.push(dist);

  // 3. Subagente crítico / validador
  let critico =
    "Esse subagente separado deve ser um crítico muito rigoroso: se a entrega não atingir o padrão esperado, ele deve continuar iterando.";
  if (validacao) {
    critico += ` Critério de validação: ${validacao}.`;
  }
  if (qualidade) {
    critico += ` Não pare até que cada subagente esteja completamente impressionado com a qualidade em comparação com ${qualidade}, comparando lado a lado às cegas e dizendo qual parece melhor.`;
  } else {
    critico +=
      " Não pare até que cada subagente esteja completamente impressionado com a qualidade da entrega.";
  }
  partes.push(critico);

  // 4. Tecnologia + fechamento
  let fecho = "";
  if (tecnologia) {
    fecho += `Faça isso em ${tecnologia}. `;
  }
  if (usarLoop) {
    fecho += "Use o comando /loop até que esteja absolutamente perfeito. ";
  }
  fecho += "Distribua os subagentes e use o ultracode.";
  if (extras) {
    fecho += ` ${extras}`;
  }
  partes.push(fecho.trim());

  return partes.join("\n\n");
}
