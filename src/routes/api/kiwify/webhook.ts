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
      GET: async () => {
        return json({ ok: true, service: "kiwify-webhook" });
      },

      POST: async ({ request }) => {
        const receivedAt = new Date().toISOString();

        try {
          const body = await request.json();
          // Kiwify may wrap the order data under `order`. Support both the
          // wrapped payload shown in the webhook logs and a flat payload.
          const order = body?.order ?? body;
          const customer = order?.Customer ?? body?.Customer;
          const product = order?.Product ?? body?.Product;

          console.log("[Kiwify] webhook recebido", {
            receivedAt,
            event: order?.webhook_event_type,
            orderStatus: order?.order_status,
            orderId: order?.order_id,
            email: customer?.email,
            productId: product?.product_id,
          });

          const email = customer?.email?.trim()?.toLowerCase();
          const orderStatus = order?.order_status;
          const customerId = customer?.id ?? order?.order_id;
          const productId = product?.product_id;

          if (!email) {
            console.error("[Kiwify] webhook sem e-mail do comprador");
            return json({ success: false, message: "E-mail do comprador não encontrado." }, 400);
          }

          if (orderStatus !== "paid") {
            console.log("[Kiwify] evento recebido sem liberação de acesso", {
              orderStatus,
              email,
            });
            return json({ success: true, message: "Evento recebido." });
          }

          const productText = [
            product?.name,
            product?.product_name,
            product?.title,
            order?.product_name,
            order?.plan,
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

          console.log("[Kiwify] acesso liberado", { email, plan, orderId: order?.order_id });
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
