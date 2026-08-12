import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

export const Route = createFileRoute("/api/access")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const authorization = request.headers.get("authorization");
        const token = authorization?.replace(/^Bearer\s+/i, "").trim();

        if (!token) {
          return Response.json({ authenticated: false, entitled: false }, { status: 401 });
        }

        const supabaseUrl = process.env.VITE_SUPABASE_URL;
        const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseUrl || !serviceRoleKey) {
          console.error("Supabase server environment variables are missing.");
          return Response.json({ authenticated: false, entitled: false }, { status: 500 });
        }

        const admin = createClient(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });

        const { data: userData, error: userError } = await admin.auth.getUser(token);
        const email = userData.user?.email?.trim().toLowerCase();

        if (userError || !email) {
          return Response.json({ authenticated: false, entitled: false }, { status: 401 });
        }

        const { data: subscription, error: subscriptionError } = await admin
          .from("subscriptions")
          .select("email")
          .ilike("email", email)
          .limit(1)
          .maybeSingle();

        if (subscriptionError) {
          console.error("Subscription lookup failed:", subscriptionError);
          return Response.json({ authenticated: true, entitled: false }, { status: 500 });
        }

        return Response.json({
          authenticated: true,
          entitled: Boolean(subscription) || email === TEST_OWNER_EMAIL,
        });
      },
    },
  },
});
