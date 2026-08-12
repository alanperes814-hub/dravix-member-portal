import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Send, Sparkles, User } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/chat")({
  head: () => ({ meta: [{ title: "Niro — Assistente" }, { name: "description", content: "Converse com o Niro, o assistente financeiro da Dravix." }] }),
  component: ChatPage,
});

type Message = { role: "user" | "assistant"; content: string };

const starters = [
  "Como começo a organizar minhas finanças?",
  "Me ajude a criar uma meta financeira.",
  "Por onde começo a estudar A Mente do Dinheiro?",
];

function NiroAvatar({ className = "" }: { className?: string }) {
  return <img src="/niro-avatar.svg" alt="Niro" className={`shrink-0 object-cover ${className}`} />;
}

async function getValidSession() {
  const current = await supabase.auth.getSession();
  if (current.data.session && (current.data.session.expires_at ?? 0) > Math.floor(Date.now() / 1000) + 60) return current.data.session;
  const refreshed = await supabase.auth.refreshSession();
  return refreshed.data.session ?? null;
}

function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Olá! Eu sou o Niro. 🦅\n\nPosso te ajudar a entender seus conteúdos, organizar suas finanças, fazer cálculos e analisar informações atuais quando necessário. O que você quer fazer hoje?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void getValidSession().then((session) => {
      if (!session) window.location.replace("/login?redirect=%2Fchat");
    });
  }, []);

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || loading) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      let session = await getValidSession();
      if (!session) {
        window.location.replace("/login?redirect=%2Fchat");
        return;
      }

      let response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ messages: next }),
      });

      if (response.status === 401) {
        session = await getValidSession();
        if (session) {
          response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ messages: next }),
          });
        }
      }

      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setMessages((current) => [...current, { role: "assistant", content: result.message ?? "Sua sessão expirou. Faça login novamente." }]);
        return;
      }
      if (!response.ok) {
        setMessages((current) => [...current, { role: "assistant", content: result.message ?? "O Niro não conseguiu responder agora. Tente novamente." }]);
        return;
      }
      setMessages((current) => [...current, { role: "assistant", content: result.message ?? "Não consegui responder agora." }]);
    } catch {
      setMessages((current) => [...current, { role: "assistant", content: "Não consegui conectar com o Niro agora. Tente novamente em instantes." }]);
    } finally {
      setLoading(false);
    }
  }

  return <main className="min-h-screen bg-background px-4 py-5 sm:px-6">
    <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-4xl flex-col overflow-hidden rounded-[2rem] border border-border bg-card/50 shadow-2xl backdrop-blur-xl">
      <header className="flex items-center gap-4 border-b border-border px-5 py-4 sm:px-7">
        <Link to="/" className="rounded-full border border-border p-2 hover:bg-accent"><ArrowLeft className="size-4" /></Link>
        <NiroAvatar className="size-11 rounded-2xl border border-primary/30 bg-black shadow-[0_0_18px_rgba(0,102,255,0.25)]" />
        <div><h1 className="font-display text-lg font-black text-foreground">Niro</h1><p className="text-xs text-muted-foreground">Seu assistente financeiro</p></div>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-brand-soft"><Sparkles className="size-3" /> Online</span>
      </header>

      <section className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
        {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
          {message.role === "assistant" && <NiroAvatar className="mt-1 size-8 rounded-xl border border-primary/20 bg-black" />}
          <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border border-border bg-background/60 text-foreground"}`}>{message.content}</div>
          {message.role === "user" && <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground"><User className="size-4" /></div>}
        </div>)}
        {loading && <div className="flex gap-3"><NiroAvatar className="size-8 rounded-xl border border-primary/20 bg-black" /><div className="rounded-2xl rounded-bl-md border border-border bg-background/60 px-4 py-3 text-sm text-muted-foreground">Pensando...</div></div>}
        {messages.length === 1 && <div className="grid gap-2 pt-2 sm:grid-cols-3">{starters.map((starter) => <button key={starter} type="button" onClick={() => void sendMessage(starter)} className="rounded-2xl border border-border bg-background/40 px-4 py-3 text-left text-xs font-medium text-muted-foreground transition hover:border-primary/30 hover:bg-primary/5 hover:text-foreground">{starter}</button>)}</div>}
      </section>

      <form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} className="border-t border-border p-4 sm:p-5">
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-background/60 p-2 focus-within:border-primary/40">
          <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder="Pergunte qualquer coisa..." rows={1} className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
          <button type="submit" disabled={loading || !input.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"><Send className="size-4" /></button>
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">O Niro fornece informações educacionais e não substitui aconselhamento financeiro profissional.</p>
      </form>
    </div>
  </main>;
}
