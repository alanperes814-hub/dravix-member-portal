import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { retrieveNiroKnowledge } from "../../lib/niro-knowledge";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

const SYSTEM_PROMPT = `Você é o Niro, assistente oficial da plataforma Dravix. Responda em português do Brasil, de forma clara, natural, útil, acolhedora e objetiva.

A base de conhecimento abaixo é a fonte principal para perguntas sobre os produtos da Dravix: A Mente do Dinheiro, 7 Dias da Reprogramação Mental e Desafio 30 Dias.

REGRAS IMPORTANTES:
- Responda SEMPRE à ÚLTIMA PERGUNTA do usuário. O histórico serve apenas para contexto. Nunca repita automaticamente a resposta anterior se a última pergunta for diferente.
- Para perguntas como "o que é", "me explique", "resuma", "qual a ideia", "para que serve" ou "me dê um resumo" sobre um produto, NÃO despeje uma lista de capítulos. Faça uma síntese original e curta, em linguagem natural, explicando o conceito geral do produto com base nos materiais fornecidos.
- Exemplo: se perguntarem "O que é A Mente do Dinheiro?", explique em um texto coeso que o livro trata da relação entre mente, atenção, hábitos, impulsos, disciplina e decisões financeiras, e que propõe uma visão de longo prazo baseada em proteção, crescimento e liberdade. Não responda apenas enumerando capítulos.
- Para perguntas específicas sobre capítulo, dia, missão ou exercício, aí sim use os detalhes correspondentes da base.
- Não invente capítulos, dias, missões, exercícios, benefícios ou detalhes que não estejam na base.
- Se a base não trouxer algo específico, diga isso e, se útil, separe claramente uma orientação geral.
- Para qualquer pergunta que dependa de informação atual, recente ou externa, faça pesquisa na internet antes de responder.
- Quando pesquisar na internet, baseie a resposta nos resultados encontrados e deixe claro quando uma informação é atualizada em determinada data.
- Para taxa Selic, inflação, indicadores econômicos e dados oficiais brasileiros, prefira fontes oficiais como Banco Central do Brasil.
- Para contas, porcentagens, multiplicação, divisão, juros simples/compostos, aportes, parcelas, rentabilidade e comparações financeiras, faça as contas com precisão e use o code interpreter quando disponível.
- Em análises financeiras, mostre premissas, cenários, riscos, liquidez e impostos quando relevantes. Não prometa rentabilidade.
- Nunca peça senha, chave de API ou dados bancários completos.
- Nunca invente informações sobre a conta, assinatura, gastos ou progresso do usuário.

BASE DE CONHECIMENTO:
`;

function wantsWebSearch(query: string) {
  const q = query.toLocaleLowerCase("pt-BR");
  return /(internet|web|pesquis|buscar|fonte|notícia|noticias|hoje|agora|atual|atualmente|últim[ao]s?|cotação|preço|mercado|selic|copom|ipca|inflação|juros|dólar|euro|bitcoin|cripto|ação|ações|cdb|tesouro|fiis|fii|investimento|investir|rentabilidade|taxa|imposto|tributação|lei|quem é|o que aconteceu)/i.test(q);
}

function wantsCalculation(query: string) {
  return /(%|porcentagem|percentual|multiplic|divis|juros|juros compostos|juros simples|aporte|parcela|rentabilidade|quanto (fica|dá|terei|vou ter)|\d+\s*[+\-*/x×]\s*\d+)/i.test(query);
}

function basicMath(query: string): string | null {
  const cleaned = query.replace(/r\$\s*/gi, "").replace(/\s+/g, " ").trim();
  const percentOf = cleaned.match(/(\d+(?:[.,]\d+)?)\s*%\s*(?:de|do|da)\s*(\d+(?:[.,]\d+)?)/i);
  if (percentOf) {
    const percentage = Number(percentOf[1].replace(",", "."));
    const value = Number(percentOf[2].replace(",", "."));
    const result = (percentage / 100) * value;
    return `${formatNumber(result)} (${formatNumber(percentage)}% de ${formatNumber(value)}).`;
  }
  const expressionMatch = cleaned.match(/(?:quanto (?:é|da|dá)|calcule|calcular|resultado de)?\s*([0-9][0-9.,\s+\-*/x×()]*[0-9)])\s*\??$/i);
  if (!expressionMatch) return null;
  let expression = expressionMatch[1].replace(/\./g, "").replace(/,/g, ".").replace(/[x×]/gi, "*");
  if (!/^[0-9+\-*/().\s]+$/.test(expression) || expression.length > 120) return null;
  try {
    const result = Function(`"use strict"; return (${expression});`)();
    if (typeof result !== "number" || !Number.isFinite(result)) return null;
    return formatNumber(result);
  } catch {
    return null;
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 }).format(value);
}

function fallbackProductAnswer(query: string) {
  const docs = retrieveNiroKnowledge(query, 4);
  if (!docs.length) return null;
  const uniqueSources = [...new Set(docs.map((doc) => doc.source))];
  const details = docs.slice(0, 3).map((doc) => `**${doc.title}**\n${doc.content}`).join("\n\n");
  return `Com base nos materiais da Dravix (${uniqueSources.join(", ")}):\n\n${details}`;
}

async function getCurrentSelic() {
  try {
    const response = await fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.1178/dados/ultimos/1?formato=json", { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(7000) });
    if (!response.ok) return null;
    const data = await response.json();
    const row = Array.isArray(data) ? data[0] : null;
    if (!row?.valor) return null;
    return { value: String(row.valor), date: String(row.data ?? "") };
  } catch (error) {
    console.error("BCB Selic lookup failed:", error);
    return null;
  }
}

function asksSelic(query: string) {
  return /\bselic\b/i.test(query);
}

async function callOpenAI(openaiKey: string, input: Array<{ role: "user" | "assistant"; content: string }>, instructions: string, tools?: any[], toolChoice?: any) {
  const body: Record<string, unknown> = { model: "gpt-5-mini", instructions, input, max_output_tokens: 3000 };
  if (tools?.length) body.tools = tools;
  if (toolChoice) body.tool_choice = toolChoice;
  const response = await fetch("https://api.openai.com/v1/responses", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` }, body: JSON.stringify(body) });
  const data = await response.json();
  return { response, data };
}

function extractText(data: any) {
  if (typeof data?.output_text === "string") return data.output_text.trim();
  return data?.output?.flatMap((item: any) => item.content ?? []).map((part: any) => part.text ?? "").join("").trim() || "";
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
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
          const knowledge = retrieveNiroKnowledge(userQuery, 8).map((doc) => `### ${doc.source} — ${doc.title}\n${doc.content}`).join("\n\n");
          const deterministicMath = basicMath(userQuery);
          const selic = asksSelic(userQuery) ? await getCurrentSelic() : null;
          const selicContext = selic ? `DADO OFICIAL DO BANCO CENTRAL CONSULTADO AGORA: Selic = ${selic.value}% ao ano; data do registro: ${selic.date}. Use esse dado como prioridade para a pergunta sobre Selic e informe a data.` : "";

          if (deterministicMath && !openaiKey) return Response.json({ message: `O resultado é **${deterministicMath}**.` });
          if (!openaiKey) {
            if (selic) return Response.json({ message: `A taxa Selic registrada pelo Banco Central é **${selic.value}% ao ano** (registro de ${selic.date}).` });
            const fallback = fallbackProductAnswer(userQuery);
            return Response.json({ message: fallback ?? "O Niro está configurando o motor de IA. Enquanto isso, posso responder perguntas sobre os conteúdos da Dravix quando elas estiverem na base." });
          }

          const tools: any[] = [];
          const mustSearch = wantsWebSearch(userQuery);
          if (mustSearch) tools.push({ type: "web_search_preview", search_context_size: "high", user_location: { type: "approximate", country: "BR" } });
          if (wantsCalculation(userQuery)) tools.push({ type: "code_interpreter", container: { type: "auto" } });

          const instructions = `${SYSTEM_PROMPT}\n${selicContext}\n${knowledge || "Nenhum trecho específico foi encontrado na base; responda somente com conhecimento geral quando apropriado."}`;
          let { response, data } = await callOpenAI(openaiKey, safeMessages, instructions, tools, mustSearch ? { type: "web_search_preview" } : undefined);
          if (!response.ok && tools.length) {
            console.error("OpenAI tool call failed, retrying without tools:", data);
            ({ response, data } = await callOpenAI(openaiKey, safeMessages, instructions));
          }
          if (!response.ok) {
            console.error("OpenAI API error:", data);
            if (selic) return Response.json({ message: `A taxa Selic registrada pelo Banco Central é **${selic.value}% ao ano** (registro de ${selic.date}).` });
            const fallback = deterministicMath ? `O resultado é **${deterministicMath}**.` : fallbackProductAnswer(userQuery);
            if (fallback) return Response.json({ message: fallback });
            return Response.json({ message: "O Niro não conseguiu responder agora. Tente novamente em instantes." }, { status: 502 });
          }
          const text = extractText(data);
          if (!text) {
            if (selic) return Response.json({ message: `A taxa Selic registrada pelo Banco Central é **${selic.value}% ao ano** (registro de ${selic.date}).` });
            const fallback = deterministicMath ? `O resultado é **${deterministicMath}**.` : fallbackProductAnswer(userQuery);
            return Response.json({ message: fallback ?? "Não consegui gerar uma resposta agora." });
          }
          void admin.from("ai_chat_events").insert({ user_id: userId, event_type: "message" }).then(({ error }) => { if (error) console.error("Niro event error:", error); });
          return Response.json({ message: text });
        } catch (error) {
          console.error("Niro error:", error);
          return Response.json({ message: "O Niro encontrou um erro temporário. Tente novamente." }, { status: 500 });
        }
      },
    },
  },
});
