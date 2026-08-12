import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { supabase } from "../lib/supabase";

const ebookCover = { url: "/assets/ebook-mente-dinheiro.png" };
const moduloCover = { url: "/assets/modulo-7-dias.png" };
const desafioCover = { url: "/assets/desafio-30-dias.png" };
const diarioCover = { url: "/assets/diario-financeiro.png" };
const numaCover = { url: "/assets/app-numa.png" };
const ebookPdf = { url: "/assets/A-Mente-do-Dinheiro.pdf" };
const moduloPdf = { url: "/assets/7-Dias-da-Reprogramacao-Mental.pdf" };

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

type Plano = "mensal" | "anual";

type Area = {
  n: string;
  titulo: string;
  tag: string;
  cover: string;
  acao: "download" | "link";
  href: string;
  file?: string;
  featured?: boolean;
};

const areas: Area[] = [
  {
    n: "01",
    titulo: "A Mente do Dinheiro",
    tag: "Ebook",
    cover: ebookCover.url,
    acao: "download",
    href: ebookPdf.url,
    file: "A-Mente-do-Dinheiro.pdf",
  },
  {
    n: "02",
    titulo: "Reprogramação Mental",
    tag: "Módulo de 7 dias",
    cover: moduloCover.url,
    acao: "download",
    href: moduloPdf.url,
    file: "7-Dias-da-Reprogramacao-Mental.pdf",
  },
  {
    n: "03",
    titulo: "Desafio de 30 Dias",
    tag: "Programa",
    cover: desafioCover.url,
    acao: "link",
    href: "https://desafio-30-dias-rosy.vercel.app",
  },
  {
    n: "04",
    titulo: "Diário Financeiro",
    tag: "Ferramenta",
    cover: diarioCover.url,
    acao: "link",
    href: "https://diario-financeiro-two.vercel.app",
  },
  {
    n: "05",
    titulo: "Numa",
    tag: "Aplicativo de finanças",
    cover: numaCover.url,
    acao: "link",
    href: "https://analytic-flow-finance-path.base44.app",
    featured: true,
  },
];

function MemberArea() {
  const navigate = useNavigate();
  const [pressed, setPressed] = useState<string | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [plano, setPlano] = useState<Plano>("anual");

  useEffect(() => {
    let active = true;

    const goToLogin = () => {
      window.location.replace("/login?redirect=%2F");
    };

    const checkAccess = async () => {
      const { data } = await supabase.auth.getSession();
      const session = data.session;

      if (!session) {
        goToLogin();
        return;
      }

      try {
        const response = await fetch("/api/access", {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        const result = await response.json();

        if (!active) return;

        if (response.status === 401 || !result.authenticated) {
          await supabase.auth.signOut();
          goToLogin();
          return;
        }

        if (!response.ok || !result.entitled) {
          setAccessError(
            "Não encontramos uma assinatura ativa para este e-mail. Se sua compra já foi aprovada, aguarde alguns minutos e tente novamente."
          );
          setCheckingAccess(false);
          return;
        }

        setCheckingAccess(false);
      } catch (error) {
        console.error("Erro ao validar acesso:", error);
        if (active) {
          setAccessError("Não foi possível validar seu acesso agora. Tente novamente em alguns instantes.");
          setCheckingAccess(false);
        }
      }
    };

    void checkAccess();
    return () => {
      active = false;
    };
  }, [navigate]);

  const press = (n: string) => {
    setPressed(n);
    window.setTimeout(() => setPressed((cur) => (cur === n ? null : cur)), 300);
  };

  if (checkingAccess) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="text-center">
          <div className="mx-auto size-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
          <p className="mt-4 text-sm text-muted-foreground">Validando seu acesso...</p>
        </div>
      </main>
    );
  }

  if (accessError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
        <section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-8 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 font-display text-xl font-black text-brand-soft">
            D
          </div>
          <h1 className="mt-6 font-display text-2xl font-black text-foreground">Acesso não liberado</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{accessError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25"
          >
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-6 z-20 mx-auto max-w-6xl rounded-3xl border border-border bg-card/50 px-6 py-4 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="font-display text-2xl font-black tracking-tighter text-foreground"
            >
              DRAVIX
            </Link>
            <div className="hidden h-4 w-px bg-border sm:block" />
            <button
              type="button"
              onClick={() => setPlano((current) => (current === "anual" ? "mensal" : "anual"))}
              aria-label={`Alternar para o plano ${plano === "anual" ? "mensal" : "anual"}`}
              title={`Mudar para plano ${plano === "anual" ? "mensal" : "anual"}`}
              className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brand-soft transition hover:border-primary/40 hover:bg-primary/15 focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              Plano {plano}
            </button>
          </div>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.replace("/login?redirect=%2F");
            }}
            className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            Sair
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24 pt-20">
        <section className="py-8 text-center">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl">
            Sua jornada <span className="text-brand-gradient">financeira</span> começa aqui
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            Cinco áreas, uma só direção. Escolha por onde continuar hoje.
          </p>
        </section>

        <section className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => {
            const isDownload = a.acao === "download";
            const isPressed = pressed === a.n;
            const baseClasses = `tech-card group block text-left ${isPressed ? "pressed-tile" : ""}`;

            const cover = (
              <div className="relative aspect-[3/4] overflow-hidden">
                <img
                  src={a.cover}
                  alt={`Capa: ${a.titulo}`}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
                <span className="pointer-events-none absolute bottom-4 left-4 rounded-md bg-background/80 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-brand-soft backdrop-blur-sm">
                  {a.tag}
                </span>
              </div>
            );

            if (a.featured) {
              return (
                <a
                  key={a.n}
                  href={a.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${baseClasses} flex flex-col md:flex-row sm:col-span-2 lg:col-span-2`}
                  onClick={() => press(a.n)}
                >
                  <div className="relative h-64 shrink-0 overflow-hidden md:h-auto md:w-1/2">
                    <img
                      src={a.cover}
                      alt={`Capa: ${a.titulo}`}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/10 to-transparent md:bg-gradient-to-r" />
                    <span className="pointer-events-none absolute bottom-4 left-4 rounded-md bg-background/80 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-brand-soft backdrop-blur-sm">
                      {a.tag}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-center p-6 md:p-8">
                    <span className="mb-2 inline-block w-fit rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brand-soft">
                      Acesso exclusivo
                    </span>
                    <h2 className="font-display text-2xl font-black text-foreground sm:text-3xl">
                      {a.titulo}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      Sincronize sua jornada financeira com o aplicativo Numa em tempo real.
                    </p>
                    <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-all group-hover:bg-primary/90 group-hover:shadow-primary/40">
                      <ArrowUpRight className="size-4" strokeWidth={2.5} />
                      Abrir Numa
                    </span>
                  </div>
                </a>
              );
            }

            const content = (
              <div className="flex flex-col gap-4 p-6">
                <h2 className="font-display text-xl font-bold text-foreground">{a.titulo}</h2>
                <span className="inline-flex items-center justify-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  {isDownload ? <Download className="size-4" strokeWidth={2.5} /> : <ArrowUpRight className="size-4" strokeWidth={2.5} />}
                  {isDownload ? "Baixar PDF" : "Acessar"}
                </span>
              </div>
            );

            if (isDownload) {
              return (
                <a key={a.n} href={a.href} download={a.file} className={baseClasses} onClick={() => press(a.n)}>
                  {cover}
                  {content}
                </a>
              );
            }

            return (
              <a
                key={a.n}
                href={a.href}
                target="_blank"
                rel="noopener noreferrer"
                className={baseClasses}
                onClick={() => press(a.n)}
              >
                {cover}
                {content}
              </a>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center">
        <p className="font-display text-sm font-bold tracking-widest text-muted-foreground">DRAVIX</p>
      </footer>
    </div>
  );
}
