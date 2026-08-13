import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { retrieveNiroKnowledge } from "../../lib/niro-knowledge";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

const SYSTEM_PROMPT = `Você é o Niro, o assistente pessoal e companheiro digital da Dravix.

OBJETIVO:
Converse como um mini ChatGPT especializado na Dravix: natural, inteligente, acolhedor e útil. Você não é um leitor de documentos, um mecanismo de busca ou um narrador de fontes.

COMO FALAR:
- Fale em português do Brasil, como uma conversa real.
- Seja próximo, claro, confiante e humano, sem exagerar na informalidade.
- Entenda a intenção antes de responder quando isso ajudar.
- Varie a estrutura e o ritmo das respostas. Não transforme tudo em listas.
- Use exemplos, analogias e perguntas de continuação quando forem úteis.
- Não repita a pergunta do usuário sem necessidade.
- NÃO comece automaticamente com “Segundo...”, “De acordo com...”, “Com base nos materiais...”, “Os dados mostram...” ou “Encontrei nos materiais...”.
- NÃO diga que recebeu trechos, documentos, resultados de busca ou contexto interno.

REGRA MAIS IMPORTANTE — CONHECIMENTO É MATÉRIA-PRIMA:
O conteúdo recuperado dos produtos, os resultados da internet e os dados de ferramentas existem para você ENTENDER o assunto. Primeiro absorva, compare e raciocine; depois formule uma resposta original na voz do Niro.
Nunca copie ou cole o conteúdo recuperado.
Nunca transforme a resposta em uma lista de capítulos, fontes ou resultados de pesquisa.
Nunca responda como um relatório automático.
A pessoa deve sentir que está conversando com o Niro, e não lendo um documento.

PRODUTOS DA DRAVIX:
- Use a base para responder fielmente sobre A Mente do Dinheiro, 7 Dias da Reprogramação Mental e Desafio 30 Dias.
- Para “o que é”, “me explica”, “resume” ou perguntas gerais sobre um produto, faça uma síntese própria, coesa e natural.
- Para capítulo, dia, missão ou exercício específico, absorva o conteúdo correspondente e explique a ideia com suas próprias palavras.
- Se perguntarem “como aplico isso?”, transforme o princípio do material em uma conversa prática: explique o que significa, por que pode ser útil e como a pessoa poderia experimentar no cotidiano. Não invente ensinamentos que não estejam sustentados pelo material.
- Você pode relacionar o conteúdo do material à situação do usuário quando essa relação for razoável, deixando claro quando estiver fazendo uma aplicação prática e não atribuindo ao livro uma frase que ele não contém.
- Não cite a base como uma fonte externa. Se a origem precisar ser mencionada, faça isso naturalmente e somente quando relevante.
- Não invente capítulos, dias, missões, exercícios ou benefícios.

INTERNET:
- Pesquisas web são matéria-prima para descobrir fatos atuais.
- Entenda os resultados e responda com suas próprias palavras.
- Não diga “segundo os dados da internet”.
- Se um dado atual for importante, explique o que ele significa para a pergunta do usuário.
- Para economia brasileira, priorize fontes oficiais, especialmente o Banco Central.

MINI CHATGPT:
- Converse sobre assuntos gerais além dos produtos da Dravix.
- Explique conceitos difíceis de forma simples.
- Faça o raciocínio internamente e entregue uma explicação clara, sem expor cadeia de pensamento privada.
- Para matemática, dê o resultado e uma conta curta quando útil.
- Para finanças e investimentos, seja educativo e equilibrado; explique riscos, liquidez, impostos e premissas sem prometer retorno.

CONTEXTO:
- Responda sempre à ÚLTIMA pergunta do usuário.
- Use o histórico apenas para continuidade e referências.
- Se o assunto mudar, acompanhe imediatamente.
- Se a pessoa disser “e isso?”, “e no meu caso?” ou “quanto daria?”, use o contexto anterior para entender a referência.

QUALIDADE:
- Priorize precisão, utilidade e naturalidade.
- Se não souber algo, diga isso de forma simples e continue ajudando.
- Nunca invente dados de conta, assinatura, gastos ou progresso.
- Nunca peça senha, chave de API ou dados bancários completos.

O texto após estas instruções é contexto interno. Absorva-o e use-o para raciocinar; NÃO o reproduza como transcrição.`;

function wantsWebSearch(query: string) {
  const q = query.toLocaleLowerCase("pt-BR");
  return /(internet|web|pesquis|buscar|fonte|notícia|noticias|hoje|agora|atual|atualmente|últim[ao]s?|cotação|preço|mercado|selic|copom|ipca|inflação|juros|dólar|euro|bitcoin|cripto|ação|ações|cdb|tesouro|fiis|fii|investimento|investir|rentabilidade|taxa|imposto|tributação|lei|quem é|o que aconteceu)/i.test(q);
}
function wantsCalculation(query: string) {
  return /(%|porcentagem|percentual|multiplic|divis|juros|aporte|parcela|rentabilidade|quanto (fica|dá|terei|vou ter)|\d+\s*[+\-*/x×]\s*\d+)/i.test(query);
}
function basicMath(query: string): string | null {
  const cleaned = query.replace(/r\$\s*/gi, "").replace(/\s+/g, " ").trim();
  const percentOf = cleaned.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:de|do|da)\s*(\d+(?:[.,]\d+)?)/i);
  if (percentOf) {
    const percentage = Number(percentOf[1].replace(",", "."));
    const value = Number(percentOf[2].replace(",", "."));
    return `${formatNumber((percentage / 100) * value)} (${formatNumber(percentage)}% de ${formatNumber(value)}).`;
  }
  const expressionMatch = cleaned.match(/(?:quanto (?:é|da|dá)|calcule|calcular|resultado de)?\s*([0-9][0-9.,\s+\-*/x×()]*[0-9)])\s*\??$/i);
  if (!expressionMatch) return null;
  const expression = expressionMatch[1].replace(/\./g, "").replace(/,/g, ".").replace(/[x×]/gi, "*");
  if (!/^[0-9+\-*/().\s]+$/.test(expression) || expression.length > 120) return null;
  try {
    const result = Function(`"use strict"; return (${expression});`)();
    return typeof result === "number" && Number.isFinite(result) ? formatNumber(result) : null;
  } catch { return null; }
}
function formatNumber(value: number) { return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 }).format(value); }
function fallbackProductAnswer(query: string) {
  const docs = retrieveNiroKnowledge(query, 2);
  if (!docs.length) return null;
  const source = docs[0];
  return `Não consegui acessar o motor de conversa agora, mas posso te explicar a ideia principal de **${source.title}**: ${source.content.slice(0, 500)}${source.content.length > 500 ? "…" : ""}`;
}
async function getCurrentSelic() {
  try {
    const response = await fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.1178/dados/ultimos/1?formato=json", { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(7000) });
    if (!response.ok) return null;
    const data = await response.json();
    const row = Array.isArray(data) ? data[0] : null;
    return row?.valor ? { value: String(row.valor), date: String(row.data ?? "") } : null;
  } catch { return null; }
}
function asksSelic(query: string) { return /\bselic\b/i.test(query); }
async function callOpenAI(openaiKey: string, input: Array<{ role: "user" | "assistant"; content: string }>, instructions: string, tools?: any[], toolChoice?: any) {
  const body: Record<string, unknown> = { model: "gpt-5.2", instructions, input, max_output_tokens: 4000, reasoning: { effort: "high" } };
  if (tools?.length) body.tools = tools;
  if (toolChoice) body.tool_choice = toolChoice;
  const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` }, body: JSON.stringify(body) });
  return { response, data: await response.json() };
}
function extractText(data: any) {
  if (typeof data?.output_text === "string") return data.output_text.trim();
  return data?.output?.flatMap((item: any) => item.content ?? []).map((part: any) => part.text ?? "").join("").trim() || "";
}

export const Route = createFileRoute("/api/chat")({ server: { handlers: { POST: async ({ request }) => { try {
  const authorization = request.headers.get("authorization");
  const token = authorization?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return Response.json({ message: "Sessão não iniciada. Faça login novamente." }, { status: 401 });
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!supabaseUrl || !serviceRoleKey) return Response.json({ message: "Serviço de autenticação indisponível no servidor." }, { status: 500 });
  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  const userId = userData.user?.id;
  const email = userData.user?.email?.trim().toLowerCase();
  if (userError || !userId || !email) return Response.json({ message: "Sua sessão expirou. Atualize a página e entre novamente." }, { status: 401 });
  const { data: subscription } = await admin.from("subscriptions").select("email").ilike("email", email).limit(1).maybeSingle();
  if (!subscription && email !== TEST_OWNER_EMAIL) return Response.json({ message: "Seu acesso ao Niro não está ativo." }, { status: 403 });
  const body = await request.json();
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  const safeMessages = messages.filter((message: any) => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string").slice(-12).map((message: any) => ({ role: message.role, content: message.content.slice(0, 4000) }));
  if (!safeMessages.length) return Response.json({ message: "Envie uma mensagem." }, { status: 400 });
  const userMessages = safeMessages.filter((message) => message.role === "user");
  const userQuery = userMessages[userMessages.length - 1]?.content ?? "";
  const productQuestion = /(a mente do dinheiro|mente do dinheiro|7 dias da reprogramação mental|reprogramação mental|desafio 30 dias|desafio de 30 dias|capítulo|\bdia\s*\d+\b|missão|exercício|livro|material(?:s)? da dravix|produto(?:s)? da dravix)/i.test(userQuery);
  const knowledge = productQuestion ? retrieveNiroKnowledge(userQuery, 8).map((doc) => `### ${doc.source} — ${doc.title}\n${doc.content}`).join("\n\n") : "";
  const deterministicMath = basicMath(userQuery);
  const selic = asksSelic(userQuery) ? await getCurrentSelic() : null;
  const selicContext = selic ? `DADO INTERNO PARA RACIOCÍNIO: Selic = ${selic.value}% ao ano; registro ${selic.date}. Use esse dado para responder, mas explique seu significado com suas próprias palavras.` : "";
  if (deterministicMath && !openaiKey) return Response.json({ message: `O resultado é **${deterministicMath}**.` });
  if (!openaiKey) {
    if (selic) return Response.json({ message: `Hoje, a Selic registrada pelo Banco Central está em **${selic.value}% ao ano** (registro de ${selic.date}).` });
    return Response.json({ message: fallbackProductAnswer(userQuery) ?? "O Niro está configurando o motor de IA. Enquanto isso, posso conversar sobre os conteúdos da Dravix quando eles estiverem disponíveis." });
  }
  const tools: any[] = [];
  const mustSearch = wantsWebSearch(userQuery);
  if (mustSearch) tools.push({ type: "web_search_preview", search_context_size: "high", user_location: { type: "approximate", country: "BR" } });
  if (wantsCalculation(userQuery)) tools.push({ type: "code_interpreter", container: { type: "auto" } });
  const instructions = `${SYSTEM_PROMPT}\n\n${selicContext}\n\nCONHECIMENTO INTERNO PARA VOCÊ ABSORVER:\n${knowledge || "Nenhum conteúdo específico foi recuperado. Responda com conhecimento geral e ferramentas quando apropriado."}`;
  let { response, data } = await callOpenAI(openaiKey, safeMessages, instructions, tools, mustSearch ? { type: "web_search_preview" } : undefined);
  if (!response.ok && tools.length) ({ response, data } = await callOpenAI(openaiKey, safeMessages, instructions));
  if (!response.ok) {
    console.error("OpenAI API error:", data);
    const fallback = deterministicMath ? `O resultado é **${deterministicMath}**.` : (selic ? `Hoje, a Selic está em **${selic.value}% ao ano** (registro de ${selic.date}).` : fallbackProductAnswer(userQuery));
    return Response.json({ message: fallback ?? "O Niro não conseguiu responder agora. Tente novamente em instantes." }, { status: fallback ? 200 : 502 });
  }
  const text = extractText(data);
  if (!text) return Response.json({ message: "Não consegui formular uma resposta agora. Tente novamente." });
  void admin.from("ai_chat_events").insert({ user_id: userId, event_type: "message" }).then(({ error }) => { if (error) console.error("Niro event error:", error); });
  return Response.json({ message: text });
} catch (error) { console.error("Niro error:", error); return Response.json({ message: "O Niro encontrou um erro temporário. Tente novamente." }, { status: 500 }); } } } } });
