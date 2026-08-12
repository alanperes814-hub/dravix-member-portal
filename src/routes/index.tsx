import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUpRight, Download, ChevronDown, Check, User, X, LogOut, KeyRound } from "lucide-react";
import { supabase } from "../lib/supabase";

const ebookCover = { url: "/assets/ebook-mente-dinheiro.png" };
const moduloCover = { url: "/assets/modulo-7-dias.png" };
const desafioCover = { url: "/assets/desafio-30-dias.png" };
const diarioCover = { url: "/assets/diario-financeiro.png" };
const numaCover = { url: "/assets/app-numa.png" };
const ebookPdf = { url: "/assets/A-Mente-do-Dinheiro.pdf" };
const moduloPdf = { url: "/assets/7-Dias-da-Reprogramacao-Mental.pdf" };
const CHECKOUTS = { mensal: "https://pay.kiwify.com.br/ROedbxj", anual: "https://pay.kiwify.com.br/mxLhx4Z" } as const;
type Plano = keyof typeof CHECKOUTS;

export const Route = createFileRoute("/")({ head: () => ({ meta: [{ title: "Área de Membros Dravix — Sua jornada financeira" }, { name: "description", content: "Acesse todos os seus materiais Dravix em um só lugar." }] }), component: MemberArea });
type Area = { n: string; titulo: string; tag: string; cover: string; acao: "download" | "link"; href: string; file?: string; featured?: boolean };
const areas: Area[] = [
  { n: "01", titulo: "A Mente do Dinheiro", tag: "Ebook", cover: ebookCover.url, acao: "download", href: ebookPdf.url, file: "A-Mente-do-Dinheiro.pdf" },
  { n: "02", titulo: "Reprogramação Mental", tag: "Módulo de 7 dias", cover: moduloCover.url, acao: "download", href: moduloPdf.url, file: "7-Dias-da-Reprogramacao-Mental.pdf" },
  { n: "03", titulo: "Desafio de 30 Dias", tag: "Programa", cover: desafioCover.url, acao: "link", href: "https://desafio-30-dias-rosy.vercel.app" },
  { n: "04", titulo: "Diário Financeiro", tag: "Ferramenta", cover: diarioCover.url, acao: "link", href: "https://diario-financeiro-two.vercel.app" },
  { n: "05", titulo: "Numa", tag: "Aplicativo de finanças", cover: numaCover.url, acao: "link", href: "https://analytic-flow-finance-path.base44.app", featured: true },
];

function MemberArea() {
  const [pressed, setPressed] = useState<string | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plano>("anual");
  const [subscriptionPlan, setSubscriptionPlan] = useState<Plano | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("Ativo");

  useEffect(() => {
    let active = true;
    const checkAccess = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { window.location.replace("/login?redirect=%2F"); return; }
      try {
        const response = await fetch("/api/access", { headers: { Authorization: `Bearer ${data.session.access_token}` } });
        const result = await response.json();
        if (!active) return;
        if (response.status === 401 || !result.authenticated) { await supabase.auth.signOut(); window.location.replace("/login?redirect=%2F"); return; }
        if (!response.ok || !result.entitled) { setAccessError("Não encontramos uma assinatura ativa para este e-mail. Se sua compra já foi aprovada, aguarde alguns minutos e tente novamente."); setCheckingAccess(false); return; }
        const currentPlan: Plano | null = result.plan === "mensal" || result.plan === "anual" ? result.plan : null;
        setSubscriptionPlan(currentPlan); setPlan(currentPlan ?? "anual"); setEmail(result.email ?? data.session.user.email ?? ""); setStatus(result.status === "active" ? "Ativo" : result.status ?? "Ativo"); setCheckingAccess(false);
      } catch (error) { console.error("Erro ao validar acesso:", error); if (active) { setAccessError("Não foi possível validar seu acesso agora. Tente novamente em alguns instantes."); setCheckingAccess(false); } }
    };
    void checkAccess(); return () => { active = false; };
  }, []);

  const press = (n: string) => { setPressed(n); window.setTimeout(() => setPressed((cur) => cur === n ? null : cur), 300); };
  const logout = async () => { await supabase.auth.signOut(); window.location.replace("/login?redirect=%2F"); };

  if (checkingAccess) return <main className="flex min-h-screen items-center justify-center bg-background px-6"><div className="text-center"><div className="mx-auto size-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary" /><p className="mt-4 text-sm text-muted-foreground">Validando seu acesso...</p></div></main>;
  if (accessError) return <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12"><section className="w-full max-w-md rounded-3xl border border-border bg-card/70 p-8 text-center shadow-2xl backdrop-blur-xl"><div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 font-display text-xl font-black text-brand-soft">D</div><h1 className="mt-6 font-display text-2xl font-black text-foreground">Acesso não liberado</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{accessError}</p><button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25">Tentar novamente</button></section></main>;

  return <div className="min-h-screen">
    <header className="sticky top-6 z-20 mx-auto max-w-6xl rounded-3xl border border-border bg-card/50 px-6 py-4 backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4"><Link to="/" className="font-display text-2xl font-black tracking-tighter text-foreground">DRAVIX</Link><div className="hidden h-4 w-px bg-border sm:block" />
          <div className="relative"><button type="button" onClick={() => setPlanOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-brand-soft transition hover:bg-primary/15">Plano {plan} <ChevronDown className={`size-3 transition-transform ${planOpen ? "rotate-180" : ""}`} /></button>
            {planOpen && <div className="absolute left-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-card p-2 shadow-2xl">{(["anual", "mensal"] as Plano[]).map((option) => <button key={option} type="button" onClick={() => { setPlan(option); setPlanOpen(false); }} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm hover:bg-accent"><span><span className="font-semibold text-foreground">Plano {option}</span><span className="block text-xs text-muted-foreground">{option === subscriptionPlan ? "Seu plano atual" : "Mudar para este plano"}</span></span>{option === plan && <Check className="size-4 text-primary" />}</button>)}{plan !== subscriptionPlan && <a href={CHECKOUTS[plan]} target="_blank" rel="noopener noreferrer" className="mt-1 block rounded-xl bg-primary px-3 py-3 text-center text-xs font-bold text-primary-foreground">Continuar para o plano {plan}</a>}</div>}
          </div>
        </div>
        <button type="button" onClick={() => setAccountOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground"><User className="size-4" /> <span className="hidden sm:inline">Minha conta</span></button>
      </div>
    </header>

    {accountOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 p-4 backdrop-blur-sm sm:items-center" onClick={() => setAccountOpen(false)}><section className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
      <div className="flex items-center justify-between"><div><p className="text-xs font-mono uppercase tracking-widest text-brand-soft">Conta</p><h2 className="mt-1 font-display text-2xl font-black text-foreground">Minha conta</h2></div><button type="button" onClick={() => setAccountOpen(false)} className="rounded-full p-2 hover:bg-accent"><X className="size-5" /></button></div>
      <div className="mt-6 rounded-2xl border border-border bg-background/50 p-4"><p className="text-xs text-muted-foreground">E-mail</p><p className="mt-1 break-all font-medium text-foreground">{email}</p></div>
      <div className="mt-3 grid grid-cols-2 gap-3"><div className="rounded-2xl border border-border p-4"><p className="text-xs text-muted-foreground">Plano</p><p className="mt-1 font-bold capitalize text-foreground">{plan}</p></div><div className="rounded-2xl border border-border p-4"><p className="text-xs text-muted-foreground">Status</p><p className="mt-1 font-bold text-primary">● {status}</p></div></div>
      <div className="mt-6 space-y-2"><button type="button" onClick={() => { setAccountOpen(false); setPlanOpen(true); }} className="flex w-full items-center gap-3 rounded-2xl border border-border px-4 py-3 text-sm font-semibold hover:bg-accent"><KeyRound className="size-4" /> Alterar plano</button><button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-2xl border border-destructive/20 px-4 py-3 text-sm font-semibold text-destructive hover:bg-destructive/10"><LogOut className="size-4" /> Sair da conta</button></div>
    </section></div>}

    <main className="mx-auto max-w-6xl px-6 pb-24 pt-16">
      <section className="rounded-[2rem] border border-border bg-card/40 p-7 shadow-xl backdrop-blur-xl sm:p-10"><p className="font-mono text-xs uppercase tracking-[0.2em] text-brand-soft">Área de membros</p><h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">Sua jornada <span className="text-brand-gradient">financeira</span> começa aqui.</h1><p className="mt-4 max-w-2xl text-base text-muted-foreground">Tudo o que você comprou na Dravix, organizado em um só lugar.</p><div className="mt-7 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-border bg-background/40 p-4"><p className="text-xs text-muted-foreground">Seu plano</p><p className="mt-1 font-bold capitalize text-foreground">Plano {plan}</p></div><div className="rounded-2xl border border-border bg-background/40 p-4"><p className="text-xs text-muted-foreground">Status</p><p className="mt-1 font-bold text-primary">● {status}</p></div><div className="rounded-2xl border border-border bg-background/40 p-4"><p className="text-xs text-muted-foreground">Conteúdos</p><p className="mt-1 font-bold text-foreground">5 disponíveis</p></div></div></section>
      <section className="mt-10"><div className="mb-5 flex items-end justify-between"><div><p className="font-mono text-xs uppercase tracking-widest text-brand-soft">Seus conteúdos</p><h2 className="mt-1 font-display text-2xl font-black text-foreground">Continue de onde parou</h2></div></div><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{areas.map((a) => { const isDownload = a.acao === "download"; const isPressed = pressed === a.n; const baseClasses = `tech-card group block text-left ${isPressed ? "pressed-tile" : ""}`; const cover = <div className="relative aspect-[3/4] overflow-hidden"><img src={a.cover} alt={`Capa: ${a.titulo}`} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" /><span className="pointer-events-none absolute bottom-4 left-4 rounded-md bg-background/80 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-brand-soft backdrop-blur-sm">{a.tag}</span></div>; if (a.featured) return <a key={a.n} href={a.href} target="_blank" rel="noopener noreferrer" className={`${baseClasses} flex flex-col md:flex-row sm:col-span-2 lg:col-span-2`} onClick={() => press(a.n)}><div className="relative h-64 shrink-0 overflow-hidden md:h-auto md:w-1/2"><img src={a.cover} alt={`Capa: ${a.titulo}`} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/10 to-transparent md:bg-gradient-to-r" /><span className="pointer-events-none absolute bottom-4 left-4 rounded-md bg-background/80 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-brand-soft backdrop-blur-sm">{a.tag}</span></div><div className="flex flex-1 flex-col justify-center p-6 md:p-8"><span className="mb-2 inline-block w-fit rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-brand-soft">Acesso exclusivo</span><h2 className="font-display text-2xl font-black text-foreground sm:text-3xl">{a.titulo}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Sincronize sua jornada financeira com o aplicativo Numa em tempo real.</p><span className="mt-6 inline-flex w-fit items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25"><ArrowUpRight className="size-4" />Abrir Numa</span></div></a>; const content = <div className="flex flex-col gap-4 p-6"><h2 className="font-display text-xl font-bold text-foreground">{a.titulo}</h2><span className="inline-flex items-center justify-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground group-hover:bg-primary group-hover:text-primary-foreground">{isDownload ? <Download className="size-4" /> : <ArrowUpRight className="size-4" />}{isDownload ? "Baixar PDF" : "Acessar"}</span></div>; return isDownload ? <a key={a.n} href={a.href} download={a.file} className={baseClasses} onClick={() => press(a.n)}>{cover}{content}</a> : <a key={a.n} href={a.href} target="_blank" rel="noopener noreferrer" className={baseClasses} onClick={() => press(a.n)}>{cover}{content}</a>; })}</div></section>
    </main>
    <footer className="border-t border-border py-8 text-center"><p className="font-display text-sm font-bold tracking-widest text-muted-foreground">DRAVIX</p></footer>

    <Link to="/chat" aria-label="Falar com o Niro" className="fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-full border border-primary/30 bg-black/90 p-2 pr-4 shadow-[0_12px_40px_rgba(0,102,255,0.35)] backdrop-blur-xl transition duration-300 hover:scale-105 hover:border-primary/60 sm:bottom-7 sm:right-7">
      <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-black shadow-[0_0_24px_rgba(0,102,255,0.45)]"><img src="/assets/niro-avatar.svg" alt="Niro" className="size-full object-cover" /></span>
      <span className="hidden text-left sm:block"><span className="block text-xs font-semibold text-primary">Niro</span><span className="block text-sm font-bold text-white">Falar com Niro</span></span>
      <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-black bg-emerald-400" aria-hidden="true" />
    </Link>
  </div>;
}
