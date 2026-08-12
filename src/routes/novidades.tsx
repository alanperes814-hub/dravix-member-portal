import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Bell, Sparkles } from "lucide-react";

export const Route = createFileRoute("/novidades")({
  head: () => ({ meta: [{ title: "Novidades — Dravix" }] }),
  component: NewsPage,
});

const news = [
  { date: "Agora", title: "Área de membros atualizada", text: "Seu painel ganhou plano, conta, progresso e uma navegação mais organizada.", icon: Sparkles },
  { date: "Em breve", title: "Novos conteúdos", text: "Novos materiais poderão ser adicionados aqui assim que forem liberados.", icon: Bell },
  { date: "Em breve", title: "Atualizações do Numa", text: "Use este espaço para acompanhar futuras novidades e melhorias do aplicativo.", icon: Sparkles },
];

function NewsPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Voltar para a área de membros</Link>
        <section className="mt-8 rounded-3xl border border-border bg-card/60 p-7 shadow-xl backdrop-blur-xl sm:p-9">
          <p className="font-mono text-xs uppercase tracking-widest text-brand-soft">Atualizações</p>
          <h1 className="mt-2 font-display text-3xl font-black text-foreground">Novidades da Dravix.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Tudo o que mudar na sua plataforma pode aparecer aqui.</p>
          <div className="mt-8 space-y-4">
            {news.map(({ date, title, text, icon: Icon }) => <article key={title} className="rounded-2xl border border-border bg-background/40 p-5"><div className="flex gap-4"><div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-brand-soft"><Icon className="size-5" /></div><div><p className="font-mono text-[10px] uppercase tracking-widest text-brand-soft">{date}</p><h2 className="mt-1 font-display text-lg font-bold text-foreground">{title}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></div></div></article>)}
          </div>
        </section>
      </div>
    </main>
  );
}
