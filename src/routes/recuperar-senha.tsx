import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/recuperar-senha")({ component: RecoverPasswordPage });

function RecoverPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const productionUrl = "https://dravix.com.br";
    const { error: authError } = await supabase.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      { redirectTo: `${productionUrl}/redefinir-senha` },
    );

    setLoading(false);
    if (authError) {
      setError("Não foi possível enviar a recuperação. Tente novamente.");
      return;
    }

    setSent(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-8 text-center shadow-2xl">
        <h1 className="font-display text-3xl font-black text-foreground">Recuperar senha</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Informe o e-mail da sua conta para receber as instruções.
        </p>
        {sent ? (
          <div className="mt-8 rounded-2xl border border-primary/20 bg-primary/10 p-5 text-sm text-muted-foreground">
            Se existir uma conta para este e-mail, as instruções de recuperação serão enviadas.
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="E-mail"
              className="w-full rounded-2xl border border-input bg-background px-4 py-3.5 text-sm"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
            >
              {loading ? "Enviando..." : "Recuperar senha"}
            </button>
          </form>
        )}
        <p className="mt-6 text-xs">
          <Link to="/login" className="font-semibold text-brand-soft hover:underline">
            Voltar para o login
          </Link>
        </p>
      </section>
    </main>
  );
}
