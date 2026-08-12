import { createFileRoute } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar — Dravix" },
      { name: "description", content: "Acesse sua área de membros Dravix." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: window.location.origin,
      },
    });

    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    setSent(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
        <div className="text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent font-display text-xl font-black text-primary-foreground shadow-lg shadow-primary/25">
            D
          </div>
          <h1 className="mt-6 font-display text-3xl font-black tracking-tight text-foreground">
            Área de Membros
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Entre com o e-mail usado na sua compra para receber um link de acesso.
          </p>
        </div>

        {sent ? (
          <div className="mt-8 rounded-2xl border border-primary/20 bg-primary/10 p-5 text-center">
            <p className="font-semibold text-foreground">Link enviado.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Confira sua caixa de entrada e toque no link para entrar na Dravix.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-5 text-sm font-semibold text-brand-soft underline-offset-4 hover:underline"
            >
              Usar outro e-mail
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-foreground">Seu e-mail</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@email.com"
                className="w-full rounded-2xl border border-input bg-background px-4 py-3.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </label>

            {error && (
              <p className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Enviando link..." : "Receber link de acesso"}
            </button>
          </form>
        )}

        <p className="mt-7 text-center text-xs leading-relaxed text-muted-foreground">
          O acesso é feito por link enviado por e-mail. Você não precisa criar ou lembrar uma senha.
        </p>
      </section>
    </main>
  );
}
