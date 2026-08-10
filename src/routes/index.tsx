import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, CalendarCheck, NotebookPen, Smartphone, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Área de Membros Dravix — Sua jornada financeira" },
      {
        name: "description",
        content:
          "Acesse todos os seus materiais Dravix: o ebook A Mente do Dinheiro, o módulo dos 7 dias, o desafio de 30 dias, o diário financeiro e o aplicativo.",
      },
      { property: "og:title", content: "Área de Membros Dravix" },
      {
        property: "og:description",
        content: "Todos os seus materiais Dravix em um só lugar, com acesso premium.",
      },
    ],
  }),
  component: MemberArea,
});

// Plano do aluno (substituir por dado real quando houver backend)
const plano: "mensal" | "anual" = "anual";

const areas = [
  {
    n: "01",
    titulo: "A Mente do Dinheiro",
    tipo: "Ebook",
    desc: "O livro base da metodologia Dravix.",
    icon: BookOpen,
  },
  {
    n: "02",
    titulo: "Módulo dos 7 Dias",
    tipo: "Reprogramação Mental",
    desc: "Sete encontros para reescrever suas crenças.",
    icon: Sparkles,
  },
  {
    n: "03",
    titulo: "Desafio de 30 Dias",
    tipo: "Programa",
    desc: "Um mês de ações práticas e mensuráveis.",
    icon: CalendarCheck,
  },
  {
    n: "04",
    titulo: "Diário Financeiro",
    tipo: "Ferramenta",
    desc: "Registre, revise e ajuste sua rota.",
    icon: NotebookPen,
  },
  {
    n: "05",
    titulo: "Aplicativo de Finanças",
    tipo: "App Dravix",
    desc: "Suas finanças no bolso, sem ruído.",
    icon: Smartphone,
  },
];

function MemberArea() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full border border-gold/40 font-display text-lg text-gold">
              D
            </span>
            <span className="font-display text-2xl tracking-[0.28em] text-gold-gradient">
              DRAVIX
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs uppercase tracking-[0.22em] text-muted-foreground sm:inline">
              Área de Membros
            </span>
            <span className="rounded-full border border-gold/35 bg-secondary/60 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-gold">
              Plano {plano}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16 sm:pt-24">
        <section className="text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">
            Bem-vindo de volta
          </p>
          <h1 className="mt-5 font-display text-5xl leading-tight sm:text-6xl">
            Sua jornada <span className="text-gold-gradient">financeira</span> começa aqui
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Cinco áreas, uma só direção. Escolha por onde continuar hoje.
          </p>
          <div className="mx-auto mt-10 h-px w-32 hairline-gold" />
        </section>

        <section className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <button key={a.n} type="button" className="cover-tile group text-left">
              {/* Placeholder da capa — substituir por <img> quando as imagens chegarem */}
              <div className="relative flex aspect-[3/4] flex-col items-center justify-center px-6">
                <div className="absolute inset-4 rounded-xl border border-gold/20" />
                <span className="font-display text-6xl text-gold/25">{a.n}</span>
                <a.icon className="mt-4 size-8 text-gold/70" strokeWidth={1.25} />
                <div className="mt-6 h-px w-16 hairline-gold" />
                <h2 className="mt-6 text-center font-display text-2xl leading-snug text-foreground">
                  {a.titulo}
                </h2>
                <p className="mt-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                  {a.tipo}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-card/60 px-5 py-4">
                <span className="text-xs text-muted-foreground">{a.desc}</span>
                <span className="whitespace-nowrap text-xs uppercase tracking-[0.18em] text-gold transition-transform duration-300 group-hover:translate-x-1">
                  Acessar →
                </span>
              </div>
            </button>
          ))}
        </section>
      </main>

      <footer className="border-t border-border/60 py-8 text-center">
        <p className="font-display text-sm tracking-[0.28em] text-muted-foreground">DRAVIX</p>
      </footer>
    </div>
  );
}
