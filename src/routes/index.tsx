import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";

import ebookCover from "@/assets/ebook-mente-dinheiro.png.asset.json";
import moduloCover from "@/assets/modulo-7-dias.png.asset.json";
import desafioCover from "@/assets/desafio-30-dias.png.asset.json";
import diarioCover from "@/assets/diario-financeiro.png.asset.json";
import numaCover from "@/assets/app-numa.png.asset.json";
import ebookPdf from "@/assets/A-Mente-do-Dinheiro.pdf.asset.json";
import moduloPdf from "@/assets/7-Dias-da-Reprogramacao-Mental.pdf.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Área de Membros Dravix — Sua jornada financeira" },
      {
        name: "description",
        content:
          "Acesse todos os seus materiais Dravix: o ebook A Mente do Dinheiro, o módulo de 7 dias, o desafio de 30 dias, o diário financeiro e o app Numa.",
      },
      { property: "og:title", content: "Área de Membros Dravix" },
      {
        property: "og:description",
        content: "Todos os seus materiais Dravix em um só lugar, com acesso premium.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MemberArea,
});

// Plano do aluno (substituir por dado real quando houver backend)
const plano: "mensal" | "anual" = "anual";

type Area = {
  n: string;
  titulo: string;
  tipo: string;
  desc: string;
  cover: string;
  acao: "download" | "link";
  href: string;
  file?: string;
};

const areas: Area[] = [
  {
    n: "01",
    titulo: "A Mente do Dinheiro",
    tipo: "Ebook",
    desc: "Baixar o PDF",
    cover: ebookCover.url,
    acao: "download",
    href: ebookPdf.url,
    file: "A-Mente-do-Dinheiro.pdf",
  },
  {
    n: "02",
    titulo: "Reprogramação Mental",
    tipo: "Módulo de 7 dias",
    desc: "Baixar o PDF",
    cover: moduloCover.url,
    acao: "download",
    href: moduloPdf.url,
    file: "7-Dias-da-Reprogramacao-Mental.pdf",
  },
  {
    n: "03",
    titulo: "Desafio de 30 Dias",
    tipo: "Programa",
    desc: "desafio.dravix.com.br",
    cover: desafioCover.url,
    acao: "link",
    href: "https://desafio.dravix.com.br",
  },
  {
    n: "04",
    titulo: "Diário Financeiro",
    tipo: "Ferramenta",
    desc: "diario.dravix.com.br",
    cover: diarioCover.url,
    acao: "link",
    href: "https://diario.dravix.com.br",
  },
  {
    n: "05",
    titulo: "Numa",
    tipo: "Aplicativo de finanças",
    desc: "analytic-flow-finance-path.base44.app",
    cover: numaCover.url,
    acao: "link",
    href: "https://analytic-flow-finance-path.base44.app",
  },
];

function MemberArea() {
  const [pressed, setPressed] = useState<string | null>(null);

  const press = (n: string) => {
    setPressed(n);
    window.setTimeout(() => setPressed((cur) => (cur === n ? null : cur)), 300);
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full border border-brand/40 font-display text-lg text-brand-soft">
              D
            </span>
            <span className="font-display text-2xl tracking-[0.28em] text-brand-gradient">
              DRAVIX
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs uppercase tracking-[0.22em] text-muted-foreground sm:inline">
              Área de Membros
            </span>
            <span className="rounded-full border border-brand/35 bg-secondary/60 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-brand-soft">
              Plano {plano}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24 pt-14 sm:pt-24">
        <section className="text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">
            Bem-vindo de volta
          </p>
          <h1 className="mt-5 font-display text-5xl leading-tight sm:text-6xl">
            Sua jornada <span className="text-brand-gradient">financeira</span> começa aqui
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Cinco áreas, uma só direção. Escolha por onde continuar hoje.
          </p>
          <div className="mx-auto mt-10 h-px w-32 hairline-brand" />
        </section>

        <section className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => {
            const isDownload = a.acao === "download";
            const commonProps = {
              className: `cover-tile group block text-left ${pressed === a.n ? "pressed-tile" : ""}`,
              onClick: () => press(a.n),
            };

            const inner = (
              <>
                <div className="relative aspect-[3/4] overflow-hidden">
                  <img
                    src={a.cover}
                    alt={`Capa: ${a.titulo}`}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-card/60 px-5 py-4">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl leading-snug text-foreground">
                      {a.titulo}
                    </h2>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                      {a.tipo}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] uppercase tracking-[0.16em] text-brand-soft transition-transform duration-300 group-hover:translate-x-1">
                    {isDownload ? (
                      <Download className="size-3.5" strokeWidth={1.75} />
                    ) : (
                      <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
                    )}
                    {isDownload ? "Baixar" : "Acessar"}
                  </span>
                </div>
              </>
            );

            if (isDownload) {
              return (
                <a key={a.n} href={a.href} download={a.file} {...commonProps}>
                  {inner}
                </a>
              );
            }

            return (
              <a
                key={a.n}
                href={a.href}
                target={a.href === "#" ? undefined : "_blank"}
                rel="noopener noreferrer"
                {...commonProps}
              >
                {inner}
              </a>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-border/60 py-8 text-center">
        <p className="font-display text-sm tracking-[0.28em] text-muted-foreground">DRAVIX</p>
      </footer>
    </div>
  );
}
