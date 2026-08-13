import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const TEST_OWNER_EMAILS = new Set(["alanperes814@gmail.com"]);

export const Route = createFileRoute("/api/access")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const authorization = request.headers.get("authorization");
        const token = authorization?.replace(/^Bearer\s+/i, "").trim();
        if (!token)
          return Response.json({ authenticated: false, entitled: false }, { status: 401 });

        const supabaseUrl = process.env["VITE_SUPABASE_URL"];
        const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        if (!supabaseUrl || !serviceRoleKey)
          return Response.json({ authenticated: false, entitled: false }, { status: 500 });

        const admin = createClient(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        const { data: userData, error: userError } = await admin.auth.getUser(token);
        const email = userData.user?.email?.trim().toLowerCase();
        if (userError || !email)
          return Response.json({ authenticated: false, entitled: false }, { status: 401 });

        const isTestOwner = TEST_OWNER_EMAILS.has(email);
        const { data: subscription, error: subscriptionError } = await admin
          .from("subscriptions")
          .select("email, plan, status")
          .ilike("email", email)
          .limit(1)
          .maybeSingle();

        if (subscriptionError && !isTestOwner) {
          console.error(
            "Access check subscription lookup failed:",
            subscriptionError.message,
            subscriptionError.code,
          );
          return Response.json({ authenticated: true, entitled: false }, { status: 500 });
        }

        // Only an ACTIVE subscription grants entitlement — a canceled or
        // expired row must not (previously any row at all counted).
        const entitled = isTestOwner || subscription?.status === "active";
        return Response.json({
          authenticated: true,
          entitled,
          role: isTestOwner ? "owner" : "member",
          email,
          status: isTestOwner ? "active" : (subscription?.status ?? "inactive"),
          plan:
            subscription?.plan === "mensal" || subscription?.plan === "anual"
              ? subscription.plan
              : "anual",
        });
      },
    },
  },
});
