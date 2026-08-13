import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const TEST_OWNER_EMAIL = "alanperes814@gmail.com";

export const Route = createFileRoute("/api/first-access")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          let body: unknown;
          try {
            body = await request.json();
          } catch {
            return Response.json({ message: "Solicitação inválida." }, { status: 400 });
          }

          const { email, password } = (body ?? {}) as {
            email?: unknown;
            password?: unknown;
          };
          const normalizedEmail = String(email ?? "")
            .trim()
            .toLowerCase();
          const normalizedPassword = String(password ?? "");

          const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!normalizedEmail || !emailPattern.test(normalizedEmail)) {
            return Response.json({ message: "Informe um e-mail válido." }, { status: 400 });
          }

          if (normalizedPassword.length < 6) {
            return Response.json(
              { message: "A senha precisa ter pelo menos 6 caracteres." },
              { status: 400 },
            );
          }

          const supabaseUrl = process.env["VITE_SUPABASE_URL"];
          const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

          if (!supabaseUrl || !serviceRoleKey) {
            console.error(
              "First access misconfigured: missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.",
            );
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

          // 1) Verifica assinatura no servidor (nunca confia no e-mail do
          // cliente para determinar direito de acesso além desta consulta).
          const { data: subscription, error: subscriptionError } = await admin
            .from("subscriptions")
            .select("email, status")
            .ilike("email", normalizedEmail)
            .limit(1)
            .maybeSingle();

          if (subscriptionError) {
            console.error(
              "First access subscription lookup failed:",
              subscriptionError.message,
              subscriptionError.code,
            );
            return Response.json(
              {
                message:
                  "Não foi possível verificar sua assinatura agora. Tente novamente em instantes.",
              },
              { status: 500 },
            );
          }

          const isTestOwner = normalizedEmail === TEST_OWNER_EMAIL;
          const hasActiveSubscription = subscription?.status === "active";

          if (!isTestOwner && !hasActiveSubscription) {
            return Response.json(
              {
                message: "Não encontramos uma compra ou assinatura ativa para este e-mail.",
              },
              { status: 403 },
            );
          }

          // 2) Verifica se já existe um usuário Auth para este e-mail usando
          // uma função de banco dedicada (get_auth_user_by_email), em vez de
          // listUsers(). listUsers() busca TODOS os usuários de uma vez e
          // falha por completo se qualquer linha tiver colunas de token
          // corrompidas — o que já derrubou o primeiro acesso de todo mundo
          // uma vez. A função RPC busca só a linha relevante e expõe apenas
          // campos não sensíveis.
          const { data: existingUsers, error: lookupError } = await admin.rpc(
            "get_auth_user_by_email",
            {
              p_email: normalizedEmail,
            },
          );

          if (lookupError) {
            console.error(
              "First access user lookup failed:",
              lookupError.message,
              lookupError.code,
            );
            return Response.json(
              {
                message:
                  "Não foi possível verificar sua conta agora. Tente novamente em instantes.",
              },
              { status: 500 },
            );
          }

          const existingUser = existingUsers?.[0] ?? null;

          // Caso B: usuário Auth já existe.
          if (existingUser) {
            const neverSignedIn = !existingUser.last_sign_in_at;

            if (!neverSignedIn) {
              // Conta já configurada e em uso — não sobrescrever a senha
              // por aqui, para não permitir que alguém sequestre uma conta
              // alheia só sabendo o e-mail.
              return Response.json(
                {
                  message:
                    "Este e-mail já possui uma conta configurada. Use o login ou a recuperação de senha.",
                },
                { status: 409 },
              );
            }

            // Conta existe mas nunca foi usada: primeiro acesso ainda não
            // concluído (ex.: tentativa anterior criou o usuário mas falhou
            // depois). Define a senha enviada e libera o acesso.
            const { error: updateError } = await admin.auth.admin.updateUserById(existingUser.id, {
              password: normalizedPassword,
              email_confirm: true,
            });

            if (updateError) {
              console.error(
                "First access password update failed:",
                updateError.message,
                updateError.status,
              );
              const status =
                updateError.status && updateError.status >= 400 && updateError.status < 500
                  ? updateError.status
                  : 500;
              return Response.json(
                {
                  message:
                    status === 422
                      ? "A senha informada não é válida. Tente uma senha diferente."
                      : "Não foi possível concluir seu acesso. Tente novamente.",
                },
                { status },
              );
            }

            return Response.json({ created: true, updated: true });
          }

          // Caso A: cliente com assinatura ativa e sem usuário Auth ainda.
          const { error: createError } = await admin.auth.admin.createUser({
            email: normalizedEmail,
            password: normalizedPassword,
            email_confirm: true,
          });

          if (createError) {
            console.error(
              "First access user creation failed:",
              createError.message,
              createError.status,
            );

            // 409/422 típicos: e-mail já registrado (corrida entre duas
            // requisições) ou senha rejeitada pelo Auth.
            if (createError.status === 422 || createError.code === "email_exists") {
              return Response.json(
                {
                  message:
                    "Este e-mail já possui uma conta. Use o login ou a recuperação de senha.",
                },
                { status: 409 },
              );
            }

            const status =
              createError.status && createError.status >= 400 && createError.status < 500
                ? createError.status
                : 500;
            return Response.json({ message: "Não foi possível criar sua conta." }, { status });
          }

          return Response.json({ created: true });
        } catch (error) {
          console.error("First access unexpected error:", error);
          return Response.json(
            { message: "Não foi possível processar sua solicitação." },
            { status: 500 },
          );
        }
      },
    },
  },
});
