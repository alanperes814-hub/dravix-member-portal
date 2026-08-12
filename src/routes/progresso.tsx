import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/progresso")({
  head: () => ({ meta: [{ title: "Meu progresso — Dravix" }] }),
  component: ProgressPage,
});

const items = [
  { id: "ebook", title: "A Mente do Dinheiro", tag: "Ebook" },
  { id: "reprogramacao", title: "Reprogramação Mental", tag: "Módulo de 7 dias" },
  { id: "desafio", title: "Desafio de 30 Dias", tag: "Programa" },
  { id: "diario", title: "Diário Financeiro", tag: "Ferramenta" },
  { id: "numa", title: "Numa", tag: "Aplicativo" },
];

function ProgressPage() {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        window.location.replace("/login?redirect=%2Fprogresso");
        return;
      }
      const { data, error: queryError } = await supabase
        .from("member_progress")
        .select("content_key, completed")
        .eq("user_id", sessionData.session.user.id);
      if (!active) return;
      if (queryError) {
        console.error(queryError);
        setError("Não foi possível carregar seu progresso. Tente novamente.");
      } else {
        setDone(Object.fromEntries((data ?? []).map((row) => [row.content_key, Boolean(row.completed)])));
      }
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, []);

  const completed = useMemo(() => items.filter((item) => done[item.id]).length, [done]);
  const percent = Math.round((completed / items.length) * 100);

  const toggle = async (id: string) => {
    const nextValue = !done[id];
    setDone((current) => ({ ...current, [id]: nextValue }));
    setSaving(id);
    setError(null);
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) {
      window.location.replace("/login?redirect=%2Fprogresso");
      return;
    }
    const { error: upsertError } = await supabase.from("member_progress").upsert({
      user_id: userId,
      content_key: id,
      completed: nextValue,
      completed_at: nextValue ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,content_key" });
    if (upsertError) {
      console.error(upsertError);
      setDone((current) => ({ ...current, [id]: !nextValue }));
      setError("Não foi possível salvar essa alteração. Tente novamente.");
    }
    setSaving(null);
  };

  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Voltar para a área de membros</Link>
        <section className="mt-8 rounded-3xl border border-border bg-card/60 p-7 shadow-xl backdrop-blur-xl sm:p-9">
          <p className="font-mono text-xs uppercase tracking-widest text-brand-soft">Seu progresso</p>
          <h1 className="mt-2 font-display text-3xl font-black text-foreground">Continue sua jornada.</h1>
          <div className="mt-7 flex items-end justify-between"><div><p className="text-sm text-muted-foreground">Conteúdos concluídos</p><p className="mt-1 text-3xl font-black text-foreground">{completed} de {items.length}</p></div><p className="font-mono text-2xl font-bold text-brand-soft">{percent}%</p></div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${percent}%` }} /></div>
          {loading ? <div className="mt-8 flex items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Carregando seu progresso...</div> : <div className="mt-7 space-y-3">{items.map((item) => <button key={item.id} type="button" disabled={saving === item.id} onClick={() => void toggle(item.id)} className="flex w-full items-center gap-4 rounded-2xl border border-border bg-background/40 p-4 text-left transition hover:bg-accent disabled:opacity-70"><span className="shrink-0">{saving === item.id ? <Loader2 className="size-6 animate-spin text-primary" /> : done[item.id] ? <CheckCircle2 className="size-6 text-primary" /> : <Circle className="size-6 text-muted-foreground" />}</span><span className="min-w-0 flex-1"><span className="block font-semibold text-foreground">{item.title}</span><span className="mt-1 block text-xs text-muted-foreground">{item.tag}</span></span><span className="text-xs font-semibold text-muted-foreground">{done[item.id] ? "Concluído" : "Marcar como concluído"}</span></button>)}</div>}
          {error && <p className="mt-5 rounded-2xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">Seu progresso agora fica vinculado à sua conta e pode acompanhar você em outros dispositivos.</p>
        </section>
      </div>
    </main>
  );
}
