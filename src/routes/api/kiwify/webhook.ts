import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/api/kiwify/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();

          console.log("Webhook Kiwify recebido:", body);

          // Só libera acesso quando o pagamento estiver aprovado
          if (body.order_status !== "paid") {
            return new Response(
              JSON.stringify({
                success: true,
                message: "Evento recebido, mas não é pagamento aprovado.",
              }),
              {
                status: 200,
                headers: {
                  "Content-Type": "application/json",
                },
              }
            );
          }

          const email = body.Customer?.email;
          const customerId = body.Customer?.id ?? body.order_id;
          const productId = body.Product?.product_id;
          const plan =
            body.Subscription?.plan?.name ??
            body.Subscription?.plan?.frequency ??
            "único";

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

          // Salva/atualiza o comprador no Supabase
          const { error } = await supabase
            .from("subscriptions")
            .upsert(
              {
                email,
                kiwify_customer_id: customerId,
                product_id: productId,
                plan,
              },
              {
                onConflict: "email",
              }
            );

          if (error) {
            console.error("Erro ao salvar assinatura:", error);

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

          console.log("Comprador liberado:", email);

          return new Response(
            JSON.stringify({
              success: true,
              message: "Compra processada com sucesso.",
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
