import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/redefinir-senha")({ component: ResetPasswordPage });

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setReady(Boolean(data.session));
      if (!data.session) {
        setError("Este link de recuperação é inválido ou expirou. Solicite uma nova recuperação de senha.");
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setReady(Boolean(session));
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    if (password !== confirmation) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError("Não foi possível alterar sua senha. Solicite um novo link de recuperação.");
      return;
    }

    setDone(true);
    await supabase.auth.signOut();
  }

  if (done) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
        <section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-8 text-center shadow-2xl">
          <h1 className="font-display text-3xl font-black text-foreground">Senha alterada</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Sua senha foi atualizada. Agora você pode entrar normalmente na Dravix.
          </p>
          <Link
            to="/login"
            className="mt-8 inline-flex w-full items-center justify-center rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground"
          >
            Ir para o login
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-8 shadow-2xl">
        <div className="text-center">
          <h1 className="font-display text-3xl font-black text-foreground">Criar nova senha</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Escolha uma nova senha para sua conta Dravix.
          </p>
        </div>

        {ready ? (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Nova senha"
              className="w-full rounded-2xl border border-input bg-background px-4 py-3.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="Confirmar nova senha"
              className="w-full rounded-2xl border border-input bg-background px-4 py-3.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            {error && (
              <p className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-primary px-5 py-3.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
            >
              {loading ? "Salvando..." : "Salvar nova senha"}
            </button>
          </form>
        ) : (
          <div className="mt-8 rounded-2xl border border-border bg-background/50 p-5 text-center text-sm text-muted-foreground">
            {error ?? "Validando o link de recuperação..."}
          </div>
        )}

        <p className="mt-6 text-center text-xs">
          <Link to="/login" className="font-semibold text-brand-soft hover:underline">
            Voltar para o login
          </Link>
        </p>
      </section>
    </main>
  );
}
