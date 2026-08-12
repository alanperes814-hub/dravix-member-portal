import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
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
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError || !data.session) {
      setLoading(false);
      setError("E-mail ou senha incorretos.");
      return;
    }

    try {
      const response = await fetch("/api/access", {
        headers: { Authorization: `Bearer ${data.session.access_token}` },
      });
      const result = await response.json();

      if (!response.ok || !result.authenticated || !result.entitled) {
        await supabase.auth.signOut();
        setLoading(false);
        setError("Não encontramos uma assinatura ativa para este e-mail.");
        return;
      }

      await navigate({ to: "/" });
    } catch {
      await supabase.auth.signOut();
      setLoading(false);
      setError("Não foi possível validar seu acesso. Tente novamente.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
        <div className="text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent font-display text-xl font-black text-primary-foreground shadow-lg shadow-primary/25">
            D
          </div>
          <h1 className="mt-6 font-display text-3xl font-black tracking-tight text-foreground">
            Entrar na Dravix
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Use o e-mail da sua compra e a senha da sua conta.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-foreground">E-mail</span>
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

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-foreground">Senha</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Sua senha"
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
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between gap-4 text-xs">
          <Link to="/primeiro-acesso" className="font-semibold text-brand-soft hover:underline">
            Primeiro acesso
          </Link>
          <Link to="/recuperar-senha" className="font-semibold text-muted-foreground hover:text-foreground hover:underline">
            Esqueci minha senha
          </Link>
        </div>

        <p className="mt-7 text-center text-xs leading-relaxed text-muted-foreground">
          Seu acesso é liberado somente para o e-mail associado a uma compra ou assinatura ativa.
        </p>
      </section>
    </main>
  );
}
