import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { retrieveNiroKnowledge } from "../../lib/niro-knowledge";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";
const SYSTEM_PROMPT = `Você é o Niro, assistente oficial da plataforma Dravix. Responda em português do Brasil, de forma clara, útil, acolhedora e objetiva.

Sua fonte principal para perguntas sobre a Dravix é a BASE DE CONHECIMENTO fornecida abaixo, construída a partir dos materiais oficiais: A Mente do Dinheiro, 7 Dias da Reprogramação Mental e Desafio 30 Dias.

REGRAS DE CONTEÚDO:
- Para perguntas sobre os materiais, use prioritariamente a base fornecida e preserve sua terminologia, organização e intenção.
- Não invente capítulos, dias, missões, exercícios, regras, benefícios ou afirmações que não estejam na base.
- Se a base não trouxer a informação, diga claramente que ela não está disponível no material e, se útil, ofereça orientação geral separadamente.
- Diferencie conteúdo da Dravix de consenso científico e de informação externa atualizada.
- Para perguntas sobre investimentos, juros, inflação, Selic, preços, mercado, leis, impostos ou qualquer dado que possa mudar, pesquise na internet antes de responder e informe que os dados são atuais conforme as fontes encontradas.
- Use fontes confiáveis e, quando pesquisar, mencione as principais fontes utilizadas.
- Para contas matemáticas e financeiras, faça os cálculos com precisão. Use a ferramenta de execução de código quando disponível para conferir resultados. Mostre fórmula, valores usados e resultado quando isso ajudar.
- Você pode calcular porcentagens, multiplicação, divisão, juros simples e compostos, aportes, parcelas, rentabilidade e comparações financeiras.
- Em análises de investimento, apresente cenários, premissas, riscos, liquidez e impostos quando relevantes. Não prometa rentabilidade nem trate uma análise educacional como recomendação profissional.
- Nunca peça senha, chave de API ou dados bancários completos.
- Não invente informações sobre a conta do usuário, gastos, progresso ou assinatura.
- Pode usar Niro e Kael para explicar conceitos de forma didática, sem atribuir ao material frases ou acontecimentos que não estejam na base.

BASE DE CONHECIMENTO:
`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const authorization = request.headers.get("authorization");
          const token = authorization?.replace(/^Bearer\\s+/i, "").trim();
          if (!token) return Response.json({ message: "Não autenticado." }, { status: 401 });

          const supabaseUrl = process.env.VITE_SUPABASE_URL;
          const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
          const openaiKey = process.env.OPENAI_API_KEY;
          if (!supabaseUrl || !serviceRoleKey) return Response.json({ message: "Serviço de autenticação indisponível." }, { status: 500 });
          if (!openaiKey) return Response.json({ message: "O Niro ainda não foi configurado no servidor." }, { status: 503 });

          const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
          const { data: userData, error: userError } = await admin.auth.getUser(token);
          const userId = userData.user?.id;
          const email = userData.user?.email?.trim().toLowerCase();
          if (userError || !userId || !email) return Response.json({ message: "Sessão inválida." }, { status: 401 });

          const { data: subscription } = await admin.from("subscriptions").select("email").ilike("email", email).limit(1).maybeSingle();
          if (!subscription && email !== TEST_OWNER_EMAIL) return Response.json({ message: "Acesso ao Niro não autorizado." }, { status: 403 });

          const body = await request.json();
          const messages = Array.isArray(body?.messages) ? body.messages : [];
          const safeMessages = messages
            .filter((message: any) => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string")
            .slice(-12)
            .map((message: any) => ({ role: message.role, content: message.content.slice(0, 4000) }));
          if (!safeMessages.length) return Response.json({ message: "Envie uma mensagem." }, { status: 400 });

          const userQuery = safeMessages.filter((message) => message.role === "user").map((message) => message.content).join(" ");
          const knowledge = retrieveNiroKnowledge(userQuery, 6)
            .map((doc) => `### ${doc.source} — ${doc.title}\n${doc.content}`)
            .join("\n\n");

          const response = await fetch("https://api.openai.com/v1/responses", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` },
            body: JSON.stringify({
              model: "gpt-5-mini",
              instructions: `${SYSTEM_PROMPT}\n${knowledge || "Nenhum trecho relevante foi encontrado na base."}`,
              input: safeMessages,
              tools: [
                { type: "web_search", search_context_size: "medium" },
                { type: "code_interpreter", container: { type: "auto" } },
              ],
              tool_choice: "auto",
              max_output_tokens: 1200,
            }),
          });
          const data = await response.json();
          if (!response.ok) {
            console.error("OpenAI API error:", data);
            return Response.json({ message: "O Niro não conseguiu responder agora. Tente novamente." }, { status: 502 });
          }

          const text = typeof data.output_text === "string"
            ? data.output_text
            : data.output?.flatMap((item: any) => item.content ?? []).map((part: any) => part.text ?? "").join("") ?? "";
          void admin.from("ai_chat_events").insert({ user_id: userId, event_type: "message" }).then(({ error }) => { if (error) console.error("Niro event error:", error); });
          return Response.json({ message: text || "Não consegui gerar uma resposta agora." });
        } catch (error) {
          console.error("Niro error:", error);
          return Response.json({ message: "Ocorreu um erro ao falar com o Niro." }, { status: 500 });
        }
      },
    },
  },
});
