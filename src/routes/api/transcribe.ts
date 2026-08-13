import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

export const Route = createFileRoute("/api/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const authorization = request.headers.get("authorization");
          const token = authorization?.replace(/^Bearer\s+/i, "").trim();
          if (!token) return Response.json({ message: "Sessão não iniciada." }, { status: 401 });
          const supabaseUrl = process.env.VITE_SUPABASE_URL;
          const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
          const openaiKey = process.env.OPENAI_API_KEY;
          if (!supabaseUrl || !serviceRoleKey || !openaiKey) return Response.json({ message: "Serviço de voz indisponível." }, { status: 500 });
          const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
          const { data: userData, error } = await admin.auth.getUser(token);
          const email = userData.user?.email?.trim().toLowerCase();
          if (error || !userData.user?.id || !email) return Response.json({ message: "Sua sessão expirou. Entre novamente." }, { status: 401 });
          const { data: subscription } = await admin.from("subscriptions").select("email").ilike("email", email).limit(1).maybeSingle();
          if (!subscription && email !== TEST_OWNER_EMAIL) return Response.json({ message: "Seu acesso ao Niro não está ativo." }, { status: 403 });
          const form = await request.formData();
          const audio = form.get("audio");
          if (!(audio instanceof File)) return Response.json({ message: "Nenhum áudio foi enviado." }, { status: 400 });
          if (audio.size > 25 * 1024 * 1024) return Response.json({ message: "O áudio é muito grande. Grave uma mensagem mais curta." }, { status: 413 });
          const upstream = new FormData();
          upstream.append("file", audio, audio.name || "niro-voice.webm");
          upstream.append("model", "gpt-4o-mini-transcribe");
          upstream.append("language", "pt");
          upstream.append("response_format", "json");
          upstream.append("prompt", "Transcrição em português brasileiro. Preserve nomes próprios, números, valores em reais, porcentagens, termos financeiros, nomes de livros e palavras em inglês. Não resuma nem corrija o conteúdo: transcreva o que a pessoa falou.");
          const response = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${openaiKey}` }, body: upstream });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) { console.error("Niro transcription error:", data); return Response.json({ message: "Não consegui transcrever sua fala. Tente novamente." }, { status: 502 }); }
          return Response.json({ text: typeof data?.text === "string" ? data.text.trim() : "" });
        } catch (error) { console.error("Niro transcription route error:", error); return Response.json({ message: "O serviço de voz encontrou um erro temporário." }, { status: 500 }); }
      },
    },
  },
});
