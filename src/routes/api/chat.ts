import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";
const SYSTEM_PROMPT = `Você é o Niro, assistente oficial da plataforma Dravix. Responda em português do Brasil, de forma clara, útil e objetiva. Ajude o assinante a entender os conteúdos da Dravix, organizar finanças pessoais e criar hábitos financeiros melhores. Não invente informações sobre a conta do usuário, seus gastos ou sua assinatura. Não dê aconselhamento financeiro profissional, jurídico ou tributário como se fosse uma garantia; quando necessário, deixe claro que são informações educacionais. Nunca peça senha, chave de API ou dados bancários completos.`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const authorization = request.headers.get("authorization");
          const token = authorization?.replace(/^Bearer\s+/i, "").trim();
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

          const response = await fetch("https://api.openai.com/v1/responses", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` },
            body: JSON.stringify({ model: "gpt-5-mini", instructions: SYSTEM_PROMPT, input: safeMessages, max_output_tokens: 700 }),
          });
          const data = await response.json();
          if (!response.ok) {
            console.error("OpenAI API error:", data);
            return Response.json({ message: "O Niro não conseguiu responder agora. Tente novamente." }, { status: 502 });
          }

          const text = typeof data.output_text === "string" ? data.output_text : data.output?.flatMap((item: any) => item.content ?? []).map((part: any) => part.text ?? "").join("") ?? "";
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
