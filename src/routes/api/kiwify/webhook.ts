import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Supabase server environment variables are not configured.");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export const Route = createFileRoute("/api/kiwify/webhook")({
  server: {
    handlers: {
      // Health check so the endpoint can be verified without sending a real purchase.
      GET: async () => {
        return json({ ok: true, service: "kiwify-webhook" });
      },

      POST: async ({ request }) => {
        const receivedAt = new Date().toISOString();

        try {
          const body = await request.json();
          console.log("[Kiwify] webhook recebido", {
            receivedAt,
            event: body?.webhook_event_type,
            orderStatus: body?.order_status,
            orderId: body?.order_id,
            email: body?.Customer?.email,
            productId: body?.Product?.product_id,
          });

          const email = body?.Customer?.email?.trim()?.toLowerCase();
          const orderStatus = body?.order_status;
          const customerId = body?.Customer?.id ?? body?.order_id;
          const productId = body?.Product?.product_id;

          if (!email) {
            console.error("[Kiwify] webhook sem e-mail do comprador");
            return json({ success: false, message: "E-mail do comprador não encontrado." }, 400);
          }

          // Only approved payments grant access.
          if (orderStatus !== "paid") {
            console.log("[Kiwify] evento recebido sem liberação de acesso", {
              orderStatus,
              email,
            });
            return json({ success: true, message: "Evento recebido." });
          }

          const productText = [
            body?.Product?.name,
            body?.Product?.product_name,
            body?.Product?.title,
            body?.product_name,
            body?.plan,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          const plan = /anual|annual|yearly/.test(productText) ? "anual" : "mensal";

          const admin = getAdminClient();
          const { error } = await admin.from("subscriptions").upsert(
            {
              email,
              kiwify_customer_id: customerId,
              product_id: productId,
              plan,
              status: "active",
            },
            { onConflict: "email" },
          );

          if (error) {
            console.error("[Kiwify] erro ao salvar assinatura", {
              message: error.message,
              code: error.code,
              details: error.details,
            });
            return json({ success: false, message: "Erro ao salvar comprador." }, 500);
          }

          console.log("[Kiwify] acesso liberado", { email, plan, orderId: body?.order_id });
          return json({ success: true, message: "Webhook processado com sucesso." });
        } catch (error) {
          console.error("[Kiwify] erro inesperado no webhook", {
            receivedAt,
            error,
          });
          return json({ success: false, message: "Erro ao processar webhook." }, 500);
        }
      },
    },
  },
});
