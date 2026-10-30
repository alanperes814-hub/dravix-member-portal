import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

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

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

function getAllowedProductIds(): Set<string> {
  return new Set(
    (process.env["KIWIFY_ALLOWED_PRODUCT_IDS"] ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
}

export const Route = createFileRoute("/api/kiwify/webhook")({
  server: {
    handlers: {
      GET: async () => json({ ok: true, service: "kiwify-webhook" }),

      POST: async ({ request }) => {
        try {
          // Kiwify's standard product webhooks are configured with a URL.
          // Use a long random bearer secret in that URL because the standard
          // webhook documentation does not specify a signed-payload header.
          const configuredSecret = process.env["KIWIFY_WEBHOOK_SECRET"];
          const suppliedSecret = new URL(request.url).searchParams.get("token") ?? "";

          if (!configuredSecret || configuredSecret.length < 32 || !suppliedSecret ||
              !safeEqual(suppliedSecret, configuredSecret)) {
            return json({ success: false, message: "Unauthorized." }, 401);
          }

          if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
            return json({ success: false, message: "Expected application/json." }, 415);
          }

          const allowedProductIds = getAllowedProductIds();
          if (allowedProductIds.size === 0) {
            console.error("[Kiwify] KIWIFY_ALLOWED_PRODUCT_IDS is not configured.");
            return json({ success: false, message: "Webhook is not configured." }, 503);
          }

          const body = await request.json();
          if (!body || typeof body !== "object" || Array.isArray(body)) {
            return json({ success: false, message: "Invalid payload." }, 400);
          }

          // Keep compatibility with both legacy PascalCase and lowercase payloads.
          const order = body.order ?? body;
          const customer = order.Customer ?? order.customer ?? body.Customer ?? body.customer;
          const product = order.Product ?? order.product ?? body.Product ?? body.product;

          const email = String(customer?.email ?? order.email ?? "")
            .trim()
            .toLowerCase();
          const orderStatus = String(
            order.order_status ?? order.status ?? body.order_status ?? body.status ?? "",
          ).toLowerCase();
          const eventType = String(
            order.webhook_event_type ?? body.webhook_event_type ?? "",
          ).toLowerCase();
          const orderId = String(order.order_id ?? order.id ?? "").trim();
          const productId = String(
            product?.product_id ?? product?.id ?? order.product_id ?? "",
          ).trim();

          if (!orderId || !productId || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return json({ success: false, message: "Missing or invalid order, product, or customer." }, 400);
          }

          // Never let a validly authenticated webhook for another Kiwify
          // product grant or revoke access to the Dravix member portal.
          if (!allowedProductIds.has(productId)) {
            console.warn("[Kiwify] Ignored event for a product outside the allowlist.", {
              orderId,
              productId,
            });
            return json({ success: true, message: "Product ignored." });
          }

          const revokingStatuses = new Set([
            "refunded",
            "chargedback",
            "chargeback",
            "canceled",
            "cancelled",
            "refused",
            "expired",
          ]);

          const isApprovedEvent =
            orderStatus === "paid" ||
            orderStatus === "approved" ||
            eventType === "compra_aprovada" ||
            eventType === "purchase_approved";

          // Unknown or non-payment events never change entitlement.
          if (!revokingStatuses.has(orderStatus) && !isApprovedEvent) {
            return json({ success: true, message: "Event acknowledged; no access change." });
          }

          const admin = getAdminClient();

          if (revokingStatuses.has(orderStatus)) {
            const { error } = await admin
              .from("subscriptions")
              .update({ status: "canceled", updated_at: new Date().toISOString() })
              .ilike("email", email);

            if (error) {
              console.error("[Kiwify] Failed to revoke subscription.", {
                message: error.message,
                code: error.code,
              });
              return json({ success: false, message: "Could not update subscription." }, 500);
            }

            return json({ success: true, message: "Subscription updated." });
          }

          const customerId = customer?.id ?? order.customer_id ?? null;
          const productText = [
            product?.name,
            product?.product_name,
            product?.title,
            order.product_name,
            order.plan,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          const plan = /anual|annual|yearly/.test(productText) ? "anual" : "mensal";

          // Upsert makes retries for the same buyer safe at the entitlement
          // level. Kiwify may retry delivery when it does not receive a 2xx.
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
            console.error("[Kiwify] Failed to save subscription.", {
              message: error.message,
              code: error.code,
            });
            return json({ success: false, message: "Could not save subscription." }, 500);
          }

          return json({ success: true, message: "Webhook processed." });
        } catch (error) {
          console.error("[Kiwify] Unexpected webhook processing error.", {
            error: error instanceof Error ? error.message : "Unknown error",
          });
          return json({ success: false, message: "Webhook processing failed." }, 500);
        }
      },
    },
  },
});
