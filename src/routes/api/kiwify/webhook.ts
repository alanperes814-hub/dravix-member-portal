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
      GET: async () => json({ ok: true, service: "kiwify-webhook" }),

      POST: async ({ request }) => {
        const receivedAt = new Date().toISOString();

        try {
          const body = await request.json();
          // The legacy Kiwify webhook payload uses PascalCase objects
          // (`Customer`, `Product`). Keep support for lowercase payloads too.
          const order = body?.order ?? body;
          const customer = order?.Customer ?? order?.customer ?? body?.Customer ?? body?.customer;
          const product = order?.Product ?? order?.product ?? body?.Product ?? body?.product;

          const email = String(customer?.email ?? order?.email ?? "")
            .trim()
            .toLowerCase();
          const orderStatus = String(
            order?.order_status ?? order?.status ?? body?.order_status ?? body?.status ?? "",
          ).toLowerCase();
          const eventType = String(
            order?.webhook_event_type ?? body?.webhook_event_type ?? "",
          ).toLowerCase();
          const customerId = customer?.id ?? order?.customer_id ?? order?.order_id;
          const productId = product?.product_id ?? product?.id ?? order?.product_id;

          console.log("[Kiwify] webhook recebido", {
            receivedAt,
            event: eventType,
            orderStatus,
            orderId: order?.order_id ?? order?.id,
            email,
            productId,
          });

          if (!email || !email.includes("@")) {
            console.error("[Kiwify] webhook sem e-mail do comprador");
            return json({ success: false, message: "E-mail do comprador não encontrado." }, 400);
          }

          const admin = getAdminClient();

          // Kiwify's webhook configuration does not require the optional
          // token field to be filled. The previous implementation rejected
          // legitimate Kiwify requests because it required ?token=... on the
          // URL, which caused every real purchase webhook to return 401.
          // Access is therefore granted only from an approved/paying event,
          // and revoked for the corresponding negative lifecycle events.
          const revokingStatuses = new Set([
            "refunded",
            "chargedback",
            "chargeback",
            "canceled",
            "cancelled",
            "refused",
            "expired",
          ]);

          if (revokingStatuses.has(orderStatus)) {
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

            return json({ success: true, message: "Assinatura atualizada." });
          }

          const isApprovedEvent =
            orderStatus === "paid" ||
            orderStatus === "approved" ||
            eventType === "compra_aprovada" ||
            eventType === "purchase_approved";

          if (!isApprovedEvent) {
            console.log("[Kiwify] evento recebido sem liberação de acesso", {
              orderStatus,
              eventType,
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

          console.log("[Kiwify] acesso liberado", {
            email,
            plan,
            orderId: order?.order_id ?? order?.id,
          });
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
