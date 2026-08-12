import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";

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

  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem("dravix-progress") || "{}")); } catch { setDone({}); }
  }, []);

  const completed = useMemo(() => items.filter((item) => done[item.id]).length, [done]);
  const percent = Math.round((completed / items.length) * 100);

  const toggle = (id: string) => {
    const next = { ...done, [id]: !done[id] };
    setDone(next);
    localStorage.setItem("dravix-progress", JSON.stringify(next));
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
          <div className="mt-7 space-y-3">
            {items.map((item) => <button key={item.id} type="button" onClick={() => toggle(item.id)} className="flex w-full items-center gap-4 rounded-2xl border border-border bg-background/40 p-4 text-left transition hover:bg-accent"><span className="shrink-0">{done[item.id] ? <CheckCircle2 className="size-6 text-primary" /> : <Circle className="size-6 text-muted-foreground" />}</span><span className="min-w-0 flex-1"><span className="block font-semibold text-foreground">{item.title}</span><span className="mt-1 block text-xs text-muted-foreground">{item.tag}</span></span><span className="text-xs font-semibold text-muted-foreground">{done[item.id] ? "Concluído" : "Marcar como concluído"}</span></button>)}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">Seu progresso é salvo neste dispositivo. A sincronização entre dispositivos poderá ser ligada ao Supabase em uma próxima etapa.</p>
        </section>
      </div>
    </main>
  );
}
