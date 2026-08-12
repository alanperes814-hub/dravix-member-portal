import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, BarChart3, Bot, CheckCircle2, CreditCard, MessageCircle, ShieldCheck, Users } from "lucide-react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/admin")({ component: AdminPage });

type Stats = { activeUsers: number; subscriptions: number; activeSubscriptions: number; monthly: number; annual: number; chatMessages: number; progressRecords: number; completedRecords: number };
type Recent = { email: string; plan: string | null; status: string | null; created_at: string };

function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<Recent[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { window.location.replace("/login?redirect=%2Fadmin"); return; }
      const response = await fetch("/api/admin", { headers: { Authorization: `Bearer ${data.session.access_token}` } });
      const result = await response.json();
      if (!response.ok || !result.admin) { setError("Acesso restrito ao administrador."); setLoading(false); return; }
      setStats(result.stats); setRecent(result.recent ?? []); setLoading(false);
    };
    void load();
  }, []);

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-background"><p className="text-sm text-muted-foreground">Carregando painel...</p></main>;
  if (error) return <main className="flex min-h-screen items-center justify-center bg-background p-6"><section className="max-w-md rounded-3xl border border-border bg-card p-8 text-center"><ShieldCheck className="mx-auto size-10 text-primary" /><h1 className="mt-4 font-display text-2xl font-black">Acesso restrito</h1><p className="mt-2 text-sm text-muted-foreground">{error}</p><Link to="/" className="mt-6 inline-flex rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Voltar para a Dravix</Link></section></main>;

  const cards = [
    ["Usuários ativos", stats?.activeUsers ?? 0, Users],
    ["Assinaturas", stats?.subscriptions ?? 0, CreditCard],
    ["Mensais", stats?.monthly ?? 0, BarChart3],
    ["Anuais", stats?.annual ?? 0, BarChart3],
    ["Mensagens do Niro", stats?.chatMessages ?? 0, MessageCircle],
    ["Registros de progresso", stats?.progressRecords ?? 0, BarChart3],
    ["Conteúdos concluídos", stats?.completedRecords ?? 0, CheckCircle2],
  ] as const;

  return <main className="min-h-screen bg-background px-5 py-8 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex items-center justify-between"><div><p className="font-mono text-xs uppercase tracking-[0.2em] text-brand-soft">Dravix</p><h1 className="mt-1 font-display text-3xl font-black text-foreground sm:text-4xl">Painel administrativo</h1></div><Link to="/" className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:bg-accent"><ArrowLeft className="size-4" /> Área de membros</Link></header>
    <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([label, value, Icon]) => <div key={label} className="rounded-3xl border border-border bg-card/60 p-6 backdrop-blur-xl"><Icon className="size-5 text-primary" /><p className="mt-5 text-xs text-muted-foreground">{label}</p><p className="mt-1 font-display text-3xl font-black text-foreground">{value}</p></div>)}</section>
    <section className="mt-6 grid gap-6 lg:grid-cols-3"><div className="rounded-3xl border border-border bg-card/60 p-6 lg:col-span-2"><div className="flex items-center gap-3"><CreditCard className="size-5 text-primary" /><h2 className="font-display text-xl font-black">Assinaturas recentes</h2></div><div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="pb-3">E-mail</th><th className="pb-3">Plano</th><th className="pb-3">Status</th></tr></thead><tbody>{recent.map((item, index) => <tr key={`${item.email}-${index}`} className="border-b border-border/60"><td className="py-3 pr-4">{item.email}</td><td className="py-3 capitalize">{item.plan ?? "—"}</td><td className="py-3 capitalize text-primary">{item.status ?? "—"}</td></tr>)}</tbody></table>{recent.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma assinatura registrada.</p>}</div></div><div className="rounded-3xl border border-border bg-card/60 p-6"><div className="flex items-center gap-3"><Bot className="size-5 text-primary" /><h2 className="font-display text-xl font-black">Niro</h2></div><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Atividade real registrada pelo assistente.</p><div className="mt-5 rounded-2xl bg-background/50 p-4"><p className="text-xs text-muted-foreground">Mensagens</p><p className="mt-1 text-2xl font-black text-foreground">{stats?.chatMessages ?? 0}</p></div><Link to="/chat" className="mt-5 inline-flex rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Abrir Niro</Link></div></section>
  </div></main>;
}
