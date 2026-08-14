import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const Route = createFileRoute("/api/check-purchase")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      POST: async ({ request }) => {
        try {
          const body = await request.json().catch(() => null);
          const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

          if (!email || !email.includes("@")) {
            return Response.json(
              { entitled: false, message: "E-mail inválido." },
              { status: 400, headers: corsHeaders },
            );
          }

          const supabaseUrl = process.env["VITE_SUPABASE_URL"];
          const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

          if (!supabaseUrl || !serviceRoleKey) {
            console.error("Purchase check is missing Supabase environment variables.");
            return Response.json(
              { entitled: false, message: "Serviço de validação indisponível." },
              { status: 500, headers: corsHeaders },
            );
          }

          const admin = createClient(supabaseUrl, serviceRoleKey, {
            auth: { autoRefreshToken: false, persistSession: false },
          });

          const { data: subscription, error } = await admin
            .from("subscriptions")
            .select("email, plan, status")
            .ilike("email", email)
            .eq("status", "active")
            .limit(1)
            .maybeSingle();

          if (error) {
            console.error("Purchase check failed:", error.message, error.code);
            return Response.json(
              { entitled: false, message: "Não foi possível validar a compra." },
              { status: 500, headers: corsHeaders },
            );
          }

          return Response.json(
            {
              entitled: Boolean(subscription),
              status: subscription?.status ?? "inactive",
              plan: subscription?.plan ?? null,
            },
            { status: 200, headers: corsHeaders },
          );
        } catch (error) {
          console.error("Unexpected purchase check error:", error);
          return Response.json(
            { entitled: false, message: "Não foi possível validar a compra." },
            { status: 500, headers: corsHeaders },
          );
        }
      },
    },
  },
});
