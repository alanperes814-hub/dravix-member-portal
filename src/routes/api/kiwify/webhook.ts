import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const supabaseUrl = process.env["VITE_SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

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
          // Verify the Kiwify webhook token before touching the body.
          // Kiwify appends ?token=... to the webhook URL you configure in
          // their dashboard; without this check anyone who discovers this
          // endpoint could POST a fake "paid" order and grant themselves
          // free access.
          const expectedToken = process.env["KIWIFY_WEBHOOK_TOKEN"];
          if (!expectedToken) {
            console.error("[Kiwify] KIWIFY_WEBHOOK_TOKEN não configurado no servidor.");
            return json({ success: false, message: "Webhook não configurado." }, 500);
          }

          const requestUrl = new URL(request.url);
          const providedToken = requestUrl.searchParams.get("token");
          if (!providedToken || providedToken !== expectedToken) {
            console.error("[Kiwify] webhook recebido com token inválido ou ausente.", {
              receivedAt,
              hasToken: Boolean(providedToken),
            });
            return json({ success: false, message: "Não autorizado." }, 401);
          }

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

          const admin = getAdminClient();

          // Statuses that should revoke access. Kiwify uses these values
          // for refunds, chargebacks and cancellations; without handling
          // them a refunded customer would keep permanent active access.
          const revokingStatuses = new Set([
            "refunded",
            "chargedback",
            "chargeback",
            "canceled",
            "cancelled",
            "refused",
            "expired",
          ]);

          if (orderStatus && revokingStatuses.has(orderStatus)) {
            const { error: revokeError } = await admin
              .from("subscriptions")
              .update({ status: "canceled", updated_at: new Date().toISOString() })
              .ilike("email", email);

            if (revokeError) {
              console.error("[Kiwify] erro ao revogar assinatura", {
                message: revokeError.message,
                code: revokeError.code,
              });
              return json({ success: false, message: "Erro ao atualizar assinante." }, 500);
            }

            console.log("[Kiwify] acesso revogado", {
              email,
              orderStatus,
              orderId: order?.order_id,
            });
            return json({ success: true, message: "Assinatura atualizada." });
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

          const { error } = await admin.from("subscriptions").upsert(
            {
              email,
              kiwify_customer_id: customerId,
              product_id: productId,
              plan,
              status: "active",
              updated_at: new Date().toISOString(),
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
