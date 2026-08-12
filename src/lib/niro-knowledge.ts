export type NiroKnowledgeDoc = { source: string; title: string; content: string };

export const NIRO_KNOWLEDGE: NiroKnowledgeDoc[] = [
  { source: "A Mente do Dinheiro", title: "Capítulo 01 — O Ciclo da Dopamina", content: "O circuito de recompensa e a diferença entre dopamina e felicidade. O material apresenta dopamina como antecipação e usa redes sociais, pornografia, compras impulsivas e vídeos curtos como exemplos de recompensa rápida que pode condicionar a atenção." },
  { source: "A Mente do Dinheiro", title: "Capítulo 02 — A Ilusão do Controle", content: "Impulso, prazer imediato, sistema límbico e córtex pré-frontal. Padrões alimentados diariamente tendem a ganhar força; cassinos, compras e validação aparecem como exemplos de ciclos de alívio emocional." },
  { source: "A Mente do Dinheiro", title: "Capítulo 03 — O Preço da Distração", content: "Economia da atenção, comparação, aprovação, desejo e consumo. Foco é apresentado como recurso valioso e estímulos constantes podem dificultar pensamento profundo." },
  { source: "A Mente do Dinheiro", title: "Capítulo 04 — A Sala do Espelho", content: "Confronto com a própria realidade e padrões que a pessoa prefere evitar. O espelho representa autoconsciência e pequenas ações repetidas constroem identidade." },
  { source: "A Mente do Dinheiro", title: "Capítulo 05 — A Disciplina Invisível", content: "Criar espaço entre vontade e ação. Um impulso perde força quando não é obedecido imediatamente. Esperar antes de agir é apresentado como controle emocional; urgência extrema pode ser emoção, não necessidade." },
  { source: "A Mente do Dinheiro", title: "Capítulo 06 — O Poder dos Hábitos Atômicos", content: "Tempo, constância e repetição. Dinheiro não cresce rápido; pequenas decisões repetidas podem produzir resultados diferentes ao longo do tempo. O texto destaca constância sobre intensidade." },
  { source: "A Mente do Dinheiro", title: "Capítulo 07 — O Jogo de Longo Prazo", content: "Três cofres: PROTEÇÃO, CRESCIMENTO e LIBERDADE. Proteção representa estabilidade e segurança; crescimento, conhecimento, investimento e construção; liberdade, tempo e escolhas. A proposta é organizar recursos em três pilhas." },
  { source: "A Mente do Dinheiro", title: "Capítulo 08 — A Matemática da Liberdade", content: "Motivação é tratada como emoção e disciplina como identidade. Repetição cria padrões. O capítulo destaca as primeiras horas do dia e a criação de um ambiente que favoreça disciplina." },
  { source: "A Mente do Dinheiro", title: "Capítulo 09 — A Arquitetura da Riqueza", content: "Contraste entre dinheiro rápido e construção gradual de riqueza. Riqueza é construída bloco por bloco, escolha por escolha e dia após dia; processos longos exigem suportar progresso invisível." },
  { source: "A Mente do Dinheiro", title: "Capítulo 10 — O Sistema Invisível", content: "Contraste entre consumo vazio e descontrole versus foco, disciplina e propósito. Atenção é tratada como moeda e tempo como recurso que não volta. Pequenas escolhas consistentes constroem liberdade." },
  { source: "7 Dias da Reprogramação Mental", title: "Dia 1 — O Controle da Atenção", content: "Acordar sem celular nos primeiros 30 minutos; beber água; arrumar a cama; respirar por 3 minutos; escrever 3 metas; trabalhar 1 hora sem interrupções. Objetivo: recuperar controle da própria mente." },
  { source: "7 Dias da Reprogramação Mental", title: "Dia 2 — Dopamina e o Cérebro Impulsivo", content: "Evitar vídeos curtos por um dia; evitar excesso de açúcar; esperar 24 horas antes de compra não essencial; observar impulsos sem agir imediatamente; anotar pensamentos." },
  { source: "7 Dias da Reprogramação Mental", title: "Dia 3 — Organização Financeira", content: "Método das 3 pilhas: Sobrevivência, Crescimento e Liberdade. Anotar gastos, cortar pequenos desperdícios e passar 24 horas sem compra desnecessária." },
  { source: "7 Dias da Reprogramação Mental", title: "Dia 4 — O Ambiente Molda Sua Mente", content: "Limpar mesa, organizar roupas, remover distrações visuais, desativar notificações não essenciais e criar local dedicado ao foco." },
  { source: "7 Dias da Reprogramação Mental", title: "Dia 5 — O Poder da Repetição", content: "Escolher um hábito positivo, repeti-lo diariamente, marcar os dias cumpridos, não falhar por dois dias seguidos e celebrar pequenas vitórias." },
  { source: "7 Dias da Reprogramação Mental", title: "Dia 6 — Controle Emocional", content: "Ficar 15 minutos em silêncio, sem celular ou música; observar pensamentos; respirar lentamente; escrever os principais medos que controlam decisões." },
  { source: "7 Dias da Reprogramação Mental", title: "Dia 7 — O Guardião da Própria Mente", content: "Escrever quem você é e quem deseja se tornar; listar hábitos negativos; criar 3 hábitos para substituí-los; planejar os próximos 30 dias e escrever uma promessa para si mesmo." },
];

const challenge = [
  ["O Ponto de Partida", "Anotar saldo atual, maior gasto do mês e uma dívida ou compromisso que costuma evitar."],
  ["O Mapa dos Gastos", "Listar os últimos 15 gastos e categorizar como Necessidade, Desejo ou Impulso."],
  ["As Vozes Herdadas", "Escrever três frases sobre dinheiro ouvidas na infância e identificar qual ainda influencia decisões."],
  ["O Gatilho Invisível", "Na próxima vontade de compra não planejada, parar 60 segundos e nomear a emoção."],
  ["Escassez ou Abundância", "Reescrever uma decisão financeira recente sob as lentes de escassez e abundância."],
  ["Consolidação — Nível 1", "Reler anotações dos Dias 1 a 5 e escrever o que mais surpreendeu."],
  ["A Pausa de 24 Horas", "Definir um valor acima do qual toda compra espera 24 horas e deixar a regra visível."],
  ["A Conta Invisível", "Identificar assinaturas e gastos recorrentes que não servem aos objetivos e escolher um para revisar."],
  ["Automatize o Certo", "Criar ou planejar uma transferência automática para uma meta financeira."],
  ["O Orçamento Real", "Dividir o dinheiro do próximo período entre necessidades, crescimento e liberdade."],
  ["A Regra do Ambiente", "Remover pelo menos três gatilhos financeiros do ambiente digital ou físico."],
  ["Consolidação — Nível 2", "Revisar as regras criadas e escolher as duas que mais ajudaram."],
  ["Um Hábito por Vez", "Escolher um hábito financeiro pequeno e praticá-lo diariamente."],
  ["O Registro", "Registrar gastos ou comportamento financeiro durante o dia."],
  ["A Identidade", "Completar 'Eu sou uma pessoa que...' com uma identidade financeira desejada."],
  ["A Recompensa", "Escolher uma pequena recompensa que não sabote o objetivo financeiro."],
  ["O Dia Difícil", "Definir a menor versão possível do hábito para dias difíceis."],
  ["Consolidação — Nível 3", "Revisar os hábitos da semana e escolher qual continuará depois do desafio."],
  ["Investindo em Você Mesmo", "Identificar uma habilidade que aumentaria sua capacidade de gerar valor e escrever um primeiro passo."],
  ["Pensar em Décadas, Não em Dias", "Estimar o que uma pequena economia mensal poderia se tornar em 10 anos."],
  ["O Custo de Oportunidade", "Escolher um gasto recente e identificar qual objetivo ele substituiu."],
  ["Dinheiro e Tempo", "Identificar uma despesa que compra tempo e outra que apenas compra estímulo."],
  ["A Visão de Futuro", "Escrever como gostaria que sua vida financeira estivesse em um ano."],
  ["Consolidação — Nível 4", "Escrever qual mudança de perspectiva mais influenciou suas decisões."],
  ["A Nova Identidade", "Escrever uma frase de identidade financeira que represente a pessoa que deseja ser."],
  ["O Sistema Pessoal", "Desenhar uma rotina financeira semanal simples."],
  ["Recaídas", "Escrever um plano de três passos para o próximo mês em que houver uma recaída financeira."],
  ["Ensinar Para Aprender", "Escolher uma prática do desafio e explicá-la em suas próprias palavras."],
  ["A Nova Normalidade", "Listar três comportamentos financeiros que já ficaram automáticos e um que ainda exige esforço."],
  ["A Virada", "Reler a frase de identidade do Dia 25 e reescrevê-la com o que você sabe agora."]
] as const;

const xp = [10,10,10,15,15,20,10,10,10,15,10,20,10,10,15,10,15,20,10,15,15,10,15,20,15,15,15,10,15,20];
challenge.forEach(([title, mission], index) => {
  NIRO_KNOWLEDGE.push({ source: "Desafio 30 Dias", title: `Dia ${index + 1} — ${title}`, content: `${mission} XP ${xp[index]}.` });
});

const STOPWORDS = new Set("a o e de do da dos das em no na nos nas para por com sem um uma que como qual quais eu você seu sua meus minhas meu minha me te isso isto aquilo onde quando porque por quê sobre".split(" "));
function normalize(value: string) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ");
}
function tokens(value: string) {
  return normalize(value).split(/\s+/).filter((token) => token.length >= 3 && !STOPWORDS.has(token));
}
export function retrieveNiroKnowledge(query: string, limit = 5) {
  const queryTokens = new Set(tokens(query));
  if (!queryTokens.size) return NIRO_KNOWLEDGE.slice(0, limit);
  return NIRO_KNOWLEDGE.map((doc) => {
    const unique = new Set(tokens(`${doc.title} ${doc.content}`));
    let score = 0;
    for (const token of queryTokens) {
      if (unique.has(token)) score += 1;
      if (normalize(doc.title).includes(token)) score += 2;
    }
    return { doc, score };
  }).sort((a, b) => b.score - a.score).filter((item) => item.score > 0).slice(0, limit).map((item) => item.doc);
}
