import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/kiwify/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();

          console.log("Webhook Kiwify recebido:", body);

          return new Response(
            JSON.stringify({
              success: true,
              message: "Webhook recebido com sucesso",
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
              message: "Erro ao processar webhook",
            }),
            {
              status: 400,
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
