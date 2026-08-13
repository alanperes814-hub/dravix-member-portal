import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

export const Route = createFileRoute("/api/first-access")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { email, password } = await request.json();
          const normalizedEmail = String(email ?? "").trim().toLowerCase();
          const normalizedPassword = String(password ?? "");

          if (!normalizedEmail || normalizedPassword.length < 6) {
            return Response.json(
              {
                message:
                  "Informe um e-mail válido e uma senha com pelo menos 6 caracteres.",
              },
              { status: 400 },
            );
          }

          const supabaseUrl = process.env.VITE_SUPABASE_URL;
          const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

          if (!supabaseUrl || !serviceRoleKey) {
            return Response.json(
              { message: "Serviço de autenticação indisponível." },
              { status: 500 },
            );
          }

          const admin = createClient(supabaseUrl, serviceRoleKey, {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          });

          const { data: subscription, error: subscriptionError } = await admin
            .from("subscriptions")
            .select("email, status")
            .ilike("email", normalizedEmail)
            .limit(1)
            .maybeSingle();

          if (subscriptionError) {
            console.error(
              "First access subscription lookup failed:",
              subscriptionError,
            );

            return Response.json(
              { message: "Não foi possível verificar sua conta." },
              { status: 500 },
            );
          }

          const isTestOwner = normalizedEmail === TEST_OWNER_EMAIL;
          const hasActiveSubscription = subscription?.status === "active";

          if (!isTestOwner && !hasActiveSubscription) {
            return Response.json(
              {
                message:
                  "Não encontramos uma compra ou assinatura ativa para este e-mail.",
              },
              { status: 403 },
            );
          }

          // Esta versão do Supabase não possui getUserByEmail().
          // Usamos listUsers(), que é compatível com o projeto atual.
          const { data: users, error: listError } =
            await admin.auth.admin.listUsers({
              page: 1,
              perPage: 1000,
            });

          if (listError) {
            console.error(
              "First access user lookup failed:",
              listError,
            );

            return Response.json(
              { message: "Não foi possível verificar sua conta." },
              { status: 500 },
            );
          }

          const existingUser = users.users.find(
            (user) =>
              user.email?.trim().toLowerCase() === normalizedEmail,
          );

          if (existingUser) {
            return Response.json(
              {
                message:
                  "Este e-mail já possui uma conta. Use o login ou a recuperação de senha.",
              },
              { status: 409 },
            );
          }

          const { error: createError } =
            await admin.auth.admin.createUser({
              email: normalizedEmail,
              password: normalizedPassword,
              email_confirm: true,
            });

          if (createError) {
            console.error(
              "First access user creation failed:",
              createError,
            );

            return Response.json(
              { message: "Não foi possível criar sua conta." },
              { status: 500 },
            );
          }

          return Response.json({ created: true });
        } catch (error) {
          console.error("First access error:", error);

          return Response.json(
            { message: "Solicitação inválida." },
            { status: 400 },
          );
        }
      },
    },
  },
});
