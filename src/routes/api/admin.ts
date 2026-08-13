import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const ADMIN_EMAIL = "alanperes814@gmail.com";

export const Route = createFileRoute("/api/admin")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const token = request.headers
          .get("authorization")
          ?.replace(/^Bearer\s+/i, "")
          .trim();
        if (!token) return Response.json({ authenticated: false, admin: false }, { status: 401 });
        const url = process.env["VITE_SUPABASE_URL"];
        const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        if (!url || !key)
          return Response.json({ error: "Servidor não configurado." }, { status: 500 });
        const admin = createClient(url, key, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        const { data, error } = await admin.auth.getUser(token);
        const email = data.user?.email?.trim().toLowerCase();
        if (error || email !== ADMIN_EMAIL)
          return Response.json({ authenticated: Boolean(email), admin: false }, { status: 403 });

        const [
          { data: subscriptions, error: subscriptionError },
          { count: chatMessages },
          { count: progressRecords },
          { count: completedRecords },
        ] = await Promise.all([
          admin.from("subscriptions").select("email, plan, status, created_at, updated_at"),
          admin.from("ai_chat_events").select("id", { count: "exact", head: true }),
          admin.from("member_progress").select("id", { count: "exact", head: true }),
          admin
            .from("member_progress")
            .select("id", { count: "exact", head: true })
            .eq("completed", true),
        ]);
        if (subscriptionError) {
          console.error(
            "Admin stats subscriptions lookup failed:",
            subscriptionError.message,
            subscriptionError.code,
          );
          return Response.json({ error: "Erro ao carregar estatísticas." }, { status: 500 });
        }
        const active = (subscriptions ?? []).filter((item) => item.status === "active");
        return Response.json({
          authenticated: true,
          admin: true,
          stats: {
            // "memberships" nunca é escrita pelo app; usuários ativos reais
            // vêm de subscriptions com status "active".
            activeUsers: active.length,
            subscriptions: subscriptions?.length ?? 0,
            activeSubscriptions: active.length,
            monthly: active.filter((item) => item.plan === "mensal").length,
            annual: active.filter((item) => item.plan === "anual").length,
            chatMessages: chatMessages ?? 0,
            progressRecords: progressRecords ?? 0,
            completedRecords: completedRecords ?? 0,
          },
          recent: (subscriptions ?? []).slice(-20).reverse(),
        });
      },
    },
  },
});
