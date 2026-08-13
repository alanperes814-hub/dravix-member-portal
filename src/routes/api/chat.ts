import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { runNiroAI } from "../../lib/niro-ai";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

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
          if (!openaiKey) return Response.json({ message: "O motor de IA do Niro ainda não está configurado no servidor." }, { status: 503 });

          const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
          const { data: userData, error: userError } = await admin.auth.getUser(token);
          const userId = userData.user?.id;
          const email = userData.user?.email?.trim().toLowerCase();
          if (userError || !userId || !email) return Response.json({ message: "Sua sessão expirou. Atualize a página e entre novamente." }, { status: 401 });

          const { data: subscription } = await admin.from("subscriptions").select("email").ilike("email", email).limit(1).maybeSingle();
          if (!subscription && email !== TEST_OWNER_EMAIL) return Response.json({ message: "Seu acesso ao Niro não está ativo." }, { status: 403 });

          const body = await request.json();
          const messages = Array.isArray(body?.messages) ? body.messages : [];
          const safeMessages = messages
            .filter((message: any) => message && (message.role === "user" || message.role === "assistant") && typeof message.content === "string")
            .slice(-12)
            .map((message: any) => ({ role: message.role, content: message.content.slice(0, 4000) }));
          if (!safeMessages.length) return Response.json({ message: "Envie uma mensagem." }, { status: 400 });

          const answer = await runNiroAI({ apiKey: openaiKey, messages: safeMessages });
          void admin.from("ai_chat_events").insert({ user_id: userId, event_type: "message" }).then(({ error }) => {
            if (error) console.error("Niro event error:", error);
          });
          return Response.json({ message: answer });
        } catch (error) {
          console.error("Niro API error:", error);
          const code = error instanceof Error ? error.message : "";
          if (code.startsWith("NIRO_AI_PROVIDER_ERROR")) return Response.json({ message: "O motor do Niro está temporariamente indisponível. Tente novamente em instantes." }, { status: 502 });
          return Response.json({ message: "O Niro encontrou um erro temporário. Tente novamente." }, { status: 500 });
        }
      },
    },
  },
});
