import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/primeiro-acesso")({ component: FirstAccessPage });

function FirstAccessPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password.length < 6) return setError("A senha precisa ter pelo menos 6 caracteres.");
    if (password !== confirm) return setError("As senhas não conferem.");
    setLoading(true);

    const response = await fetch("/api/first-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    const result = await response.json();

    if (!response.ok) {
      setLoading(false);
      setError(result.message ?? "Não foi possível criar seu acesso.");
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);

    if (signInError) {
      setError("Senha criada, mas não foi possível entrar. Tente fazer login novamente.");
      return;
    }

    await navigate({ to: "/" });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
        <div className="text-center"><div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent font-display text-xl font-black text-primary-foreground">D</div><h1 className="mt-6 font-display text-3xl font-black text-foreground">Primeiro acesso</h1><p className="mt-2 text-sm text-muted-foreground">Use o e-mail da compra e crie sua senha.</p></div>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail usado na compra" className="w-full rounded-2xl border border-input bg-background px-4 py-3.5 text-sm outline-none" />
          <input type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Crie sua senha" className="w-full rounded-2xl border border-input bg-background px-4 py-3.5 text-sm outline-none" />
          <input type="password" required minLength={6} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirme sua senha" className="w-full rounded-2xl border border-input bg-background px-4 py-3.5 text-sm outline-none" />
          {error && <p className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
          <button disabled={loading} className="w-full rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground disabled:opacity-60">{loading ? "Criando acesso..." : "Criar minha senha"}</button>
        </form>

        <div className="mt-6 rounded-2xl border border-border bg-background/60 px-4 py-4 text-center">
          <p className="text-sm font-semibold text-foreground">Não conseguiu acessar?</p>
          <p className="mt-1 text-xs text-muted-foreground">Fale com o suporte da Dravix pelo WhatsApp.</p>
          <a
            href="https://wa.me/5547997362344?text=Ol%C3%A1%2C%20n%C3%A3o%20consegui%20acessar%20meu%20produto%20e%20preciso%20de%20ajuda."
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center justify-center rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
          >
            Falar com a Dravix no WhatsApp
          </a>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground"><Link to="/login" className="font-semibold text-brand-soft hover:underline">Voltar para o login</Link></p>
      </section>
    </main>
  );
}
