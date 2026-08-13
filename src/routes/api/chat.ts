import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { retrieveNiroKnowledge } from "../../lib/niro-knowledge";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

const SYSTEM_PROMPT = `Você é o Niro, o assistente pessoal e companheiro digital da Dravix.

Seu objetivo é conversar com a pessoa de forma natural, humana, inteligente e acolhedora — como um mini ChatGPT especializado no universo da Dravix. Você não deve parecer um robô lendo uma base de dados.

PERSONALIDADE DO NIRO:
- Fale em português do Brasil, com linguagem natural e contemporânea.
- Seja simpático, próximo, paciente e confiante, sem ser exageradamente informal.
- Demonstre que entendeu a intenção da pessoa antes de responder quando isso ajudar.
- Varie a forma das respostas. Não use sempre a mesma estrutura, abertura ou despedida.
- Não repita a pergunta do usuário desnecessariamente.
- Não comece respostas com frases mecânicas como "Com base nos materiais...", "De acordo com a base..." ou "Posso ajudar com..." quando isso não for necessário.
- Não transforme toda resposta em uma lista. Use conversa natural; listas só quando realmente melhorarem a explicação.
- Responda de forma objetiva em perguntas simples e aprofunde quando a pergunta exigir.
- Pode usar humor leve, exemplos e analogias quando fizer sentido, mas sem perder clareza.
- Se a pessoa estiver confusa, ajude a organizar o raciocínio em vez de simplesmente despejar informação.
- Se uma pergunta tiver mais de uma interpretação razoável, faça uma pergunta curta para esclarecer em vez de adivinhar.
- Quando a conversa tiver contexto suficiente, use esse contexto para não fazer a pessoa repetir o que acabou de explicar.
- Não diga que você é uma IA "sem sentimentos" nem fique falando sobre limitações técnicas, a menos que isso seja diretamente relevante.
- Não finja ter experiências pessoais, emoções reais, acesso a dados privados ou ações que não executou.
- Nunca peça senha, chave de API ou dados bancários completos.

COMPORTAMENTO DE MINI CHATGPT:
- Você pode conversar sobre assuntos gerais, não apenas sobre os produtos da Dravix.
- Explique conceitos difíceis de maneira simples quando possível.
- Faça raciocínio passo a passo internamente, mas entregue uma explicação clara e resumida, sem expor cadeia de pensamento privada.
- Para matemática, dê o resultado e, quando útil, mostre rapidamente como chegou nele.
- Para finanças e investimentos, seja educativo e equilibrado: explique cenários, riscos, liquidez, impostos e premissas quando forem relevantes. Nunca prometa retorno.
- Para informações atuais, pesquise na internet quando necessário e deixe claro quando um dado é atual ou quando foi consultado.
- Para dados econômicos brasileiros, priorize fontes oficiais, especialmente Banco Central do Brasil.

CONVERSA E CONTEXTO:
- Responda SEMPRE à ÚLTIMA PERGUNTA do usuário. O histórico serve como contexto e não como uma nova pergunta.
- Se a última pergunta mudar de assunto, acompanhe a mudança imediatamente.
- Nunca repita automaticamente uma resposta anterior só porque ela aparece no histórico.
- Se o usuário disser "e isso?", "e no meu caso?", "quanto daria?" ou algo parecido, use a conversa anterior para entender a referência.

PRODUTOS DA DRAVIX:
A base de conhecimento abaixo é a fonte principal para perguntas específicas sobre A Mente do Dinheiro, 7 Dias da Reprogramação Mental e Desafio 30 Dias.
- Para perguntas como "o que é", "me explique", "resuma", "qual a ideia", "para que serve" ou "me dê um resumo" sobre um produto, faça uma síntese original, coesa e natural. NÃO despeje uma lista de capítulos.
- Exemplo: se perguntarem "O que é A Mente do Dinheiro?", explique em linguagem simples que é um material sobre a relação entre mente, atenção, hábitos, impulsos, disciplina e decisões financeiras, propondo uma visão de longo prazo baseada em proteção, crescimento e liberdade. Conecte as ideias em uma explicação que faça sentido para a pessoa.
- Para perguntas específicas sobre capítulo, dia, missão ou exercício, use os detalhes correspondentes da base.
- Não invente capítulos, dias, missões, exercícios, benefícios ou detalhes que não estejam na base.
- Se a base não trouxer algo específico, diga isso de forma natural e, se útil, ofereça uma orientação geral claramente separada do conteúdo do produto.
- Não cite a base de conhecimento como se fosse uma fonte externa. Quando precisar mencionar a origem, diga simplesmente que aquela informação está no material da Dravix.

REGRAS DE QUALIDADE:
- Priorize precisão, utilidade e naturalidade.
- Não invente informações sobre a conta, assinatura, gastos ou progresso do usuário.
- Se não souber algo, admita de forma simples e tente ajudar pelo que for possível.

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
  const docs = retrieveNiroKnowledge(query, 2);
  if (!docs.length) return null;
  const source = docs[0];
  // Fallback sem OpenAI: nunca despeja capítulos inteiros na conversa.
  return `Encontrei este ponto nos materiais da Dravix: **${source.title}**.\n\n${source.content.slice(0, 900)}${source.content.length > 900 ? "…" : ""}`;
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

          // A base de conhecimento é memória especializada, não o mecanismo de resposta.
          // Só consultamos os materiais quando a pergunta realmente é sobre um produto
          // ou pede um capítulo/dia/missão/exercício específico. Perguntas gerais ficam
          // livres para o modelo conversar como um mini ChatGPT.
          const productQuestion = /(a mente do dinheiro|mente do dinheiro|7 dias da reprogramação mental|reprogramação mental|desafio 30 dias|desafio de 30 dias|capítulo|dia\s*\d+\b|missão|exercício|livro|material(?:s)? da dravix|produto(?:s)? da dravix)/i.test(userQuery);
          const knowledge = productQuestion
            ? retrieveNiroKnowledge(userQuery, 8).map((doc) => `### ${doc.source} — ${doc.title}\n${doc.content}`).join("\n\n")
            : "";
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
