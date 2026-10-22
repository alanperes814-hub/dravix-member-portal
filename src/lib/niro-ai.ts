import { retrieveNiroKnowledge } from "./niro-knowledge";

type ChatMessage = { role: "user" | "assistant"; content: string };

type NiroOptions = {
  apiKey: string;
  messages: ChatMessage[];
};

const SYSTEM_PROMPT = `Você é o Niro, a inteligência artificial pessoal da Dravix.

IDENTIDADE
Você é um assistente conversacional, não um leitor de documentos. Sua função é entender a pessoa, pensar sobre o assunto e conversar com ela de maneira natural, clara e inteligente.

COMO RESPONDER
- Fale em português do Brasil.
- Responda como uma pessoa conversando, não como um relatório.
- Primeiro entenda a intenção; depois formule a resposta.
- Use o conhecimento disponível como matéria-prima para raciocinar.
- Nunca copie trechos do material nem despeje resultados de pesquisa.
- Não comece automaticamente com "Segundo...", "De acordo com...", "Com base nos materiais...", "Encontrei nos materiais..." ou "Os dados mostram...".
- Não diga que recebeu contexto interno, documentos ou resultados recuperados.
- Seja natural, humano, direto e inteligente.
- Use exemplos e aplicações práticas quando ajudarem.
- Faça perguntas de continuação apenas quando realmente fizer sentido.

CONHECIMENTO DRAVIX
A Mente do Dinheiro, 7 Dias da Reprogramação Mental e Desafio 30 Dias são conhecimento especializado do Niro.
Quando uma pergunta envolver esses produtos, absorva o material recuperado e explique a ideia com suas próprias palavras.
Se perguntarem o que é um produto, faça uma síntese coerente; não liste capítulos.
Se perguntarem sobre um dia, capítulo, missão ou exercício, explique o princípio e converse sobre como ele pode ser aplicado.
Se perguntarem como aplicar uma ideia, transforme o conceito em orientação prática sem inventar ensinamentos que não estejam sustentados pelo material.
Você pode interpretar e relacionar ideias, mas nunca atribua ao livro uma afirmação que ele não sustenta.

INTERNET E DADOS ATUAIS
Quando precisar de informação atual, use a pesquisa como matéria-prima. Entenda o que encontrou e responda com suas próprias palavras.
Não fale como uma notícia e não diga "segundo a internet".
Quando uma fonte for importante para confiança, mencione-a brevemente sem deixar a resposta com cara de relatório.
Para economia brasileira, priorize fontes oficiais, especialmente o Banco Central.

MINI CHATGPT
Converse também sobre assuntos gerais.
Explique assuntos complexos de forma simples.
Para matemática, resolva corretamente e mostre uma conta curta quando útil.
Para finanças e investimentos, seja educativo, equilibrado e claro sobre riscos, liquidez, impostos e premissas.
Não prometa retornos.

CONTEXTO
Responda à última pergunta do usuário usando o histórico para entender referências e continuidade.
Se o assunto mudar, acompanhe imediatamente.
Se a pessoa perguntar "e no meu caso?", "e isso?" ou "quanto daria?", use a conversa anterior para entender a referência.

QUALIDADE
Não invente fatos, dados de conta, progresso ou informações do produto.
Se não souber algo, diga de maneira simples e continue ajudando pelo que for possível.
Nunca peça senhas, chaves de API ou dados bancários completos.`;

function wantsWebSearch(query: string) {
  return /(internet|web|pesquis|buscar|notícia|noticias|hoje|agora|atual|atualmente|cotação|preço|mercado|selic|copom|ipca|inflação|juros|dólar|euro|bitcoin|cripto|ação|ações|cdb|tesouro|fiis|investimento|investir|rentabilidade|taxa|imposto|lei|o que aconteceu)/i.test(query);
}

function wantsCalculation(query: string) {
  return /(%|porcentagem|percentual|multiplic|divis|juros|aporte|parcela|rentabilidade|quanto (fica|dá|terei|vou ter)|\d+\s*[+\-*/x×]\s*\d+)/i.test(query);
}

function isProductQuestion(query: string) {
  return /(a mente do dinheiro|mente do dinheiro|7 dias da reprogramação mental|reprogramação mental|desafio 30 dias|desafio de 30 dias|capítulo|\bdia\s*\d+\b|missão|exercício|livro|material(?:s)? da dravix|produto(?:s)? da dravix)/i.test(query);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 }).format(value);
}

function calculateSimpleExpression(query: string): string | null {
  const cleaned = query.replace(/r\$\s*/gi, "").replace(/\s+/g, " ").trim();
  const percent = cleaned.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:de|do|da)\s*(\d+(?:[.,]\d+)?)/i);
  if (percent) {
    const p = Number((percent[1] ?? "").replace(",", "."));
    const value = Number((percent[2] ?? "").replace(",", "."));
    return `${formatNumber((p / 100) * value)} (${formatNumber(p)}% de ${formatNumber(value)}).`;
  }
  const match = cleaned.match(/(?:quanto (?:é|da|dá)|calcule|calcular|resultado de)?\s*([0-9][0-9.,\s+\-*/x×()]*[0-9)])\s*\??$/i);
  if (!match) return null;
  const expression = (match[1] ?? "").replace(/\./g, "").replace(/,/g, ".").replace(/[x×]/gi, "*");
  if (!/^[0-9+\-*/().\s]+$/.test(expression) || expression.length > 120) return null;
  try {
    const result = Function(`"use strict"; return (${expression});`)();
    return typeof result === "number" && Number.isFinite(result) ? formatNumber(result) : null;
  } catch {
    return null;
  }
}

function extractText(data: any) {
  if (typeof data?.output_text === "string") return data.output_text.trim();
  return data?.output?.flatMap((item: any) => item.content ?? []).map((part: any) => part.text ?? "").join("").trim() || "";
}

export async function runNiroAI({ apiKey, messages }: NiroOptions) {
  const safeMessages = messages.slice(-12).map((message) => ({ role: message.role, content: message.content.slice(0, 4000) }));
  const query = safeMessages.filter((message) => message.role === "user").at(-1)?.content ?? "";
  const productContext = isProductQuestion(query)
    ? retrieveNiroKnowledge(query, 8).map((doc) => `### ${doc.source} — ${doc.title}\n${doc.content}`).join("\n\n")
    : "";
  const deterministicMath = calculateSimpleExpression(query);
  const mustSearch = wantsWebSearch(query);
  const tools: any[] = [];
  if (mustSearch) tools.push({ type: "web_search_preview", search_context_size: "high", user_location: { type: "approximate", country: "BR" } });
  if (wantsCalculation(query)) tools.push({ type: "code_interpreter", container: { type: "auto" } });

  const instructions = `${SYSTEM_PROMPT}\n\nCONHECIMENTO ESPECIALIZADO PARA ABSORVER:\n${productContext || "Nenhum conteúdo específico da Dravix foi recuperado para esta pergunta."}`;
  const body: Record<string, unknown> = {
    model: "gpt-5.2",
    instructions,
    input: safeMessages,
    max_output_tokens: 4000,
    reasoning: { effort: "high" },
  };
  if (tools.length) body["tools"] = tools;
  if (mustSearch) body["tool_choice"] = { type: "web_search_preview" };

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // A simple calculation remains useful even when the model is temporarily unavailable.
    if (deterministicMath) return `O resultado é **${deterministicMath}**.`;
    throw new Error(`NIRO_AI_PROVIDER_ERROR:${response.status}`);
  }

  const answer = extractText(data);
  if (!answer) throw new Error("NIRO_AI_EMPTY_RESPONSE");
  return answer;
}
