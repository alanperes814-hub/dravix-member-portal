import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const Route = createFileRoute("/api/kiwify/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();

          console.log("Webhook Kiwify recebido:", body);

          const email = body.Customer?.email;
          const customerId = body.Customer?.id ?? body.order_id;
          const productId = body.Product?.product_id;

          if (!email) {
            return new Response(
              JSON.stringify({
                success: false,
                message: "E-mail do comprador não encontrado.",
              }),
              {
                status: 400,
                headers: {
                  "Content-Type": "application/json",
                },
              }
            );
          }

          // Compra aprovada: libera/acumula o acesso
          if (body.order_status === "paid") {
            const { error } = await supabaseAdmin
              .from("subscriptions")
              .upsert(
                {
                  email,
                  kiwify_customer_id: customerId,
                  product_id: productId,
                  plan: "mensal",
                },
                {
                  onConflict: "email",
                }
              );

            if (error) {
              console.error("Erro ao salvar comprador:", error);

              return new Response(
                JSON.stringify({
                  success: false,
                  message: "Erro ao salvar comprador.",
                }),
                {
                  status: 500,
                  headers: {
                    "Content-Type": "application/json",
                  },
                }
              );
            }

            console.log("Acesso liberado para:", email);
          }

          return new Response(
            JSON.stringify({
              success: true,
              message: "Webhook processado com sucesso.",
            }),
            {
              status: 200,
              headers: {
                "Content-Type": "application/json",
              },
            }
          );
        } catch (error) {
          console.error("Erro no webhook Kiwify:", error);

          return new Response(
            JSON.stringify({
              success: false,
              message: "Erro ao processar webhook.",
            }),
            {
              status: 500,
              headers: {
                "Content-Type": "application/json",
              },
            }
          );
        }
      },
    },
  },
});
