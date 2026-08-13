import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Send, Sparkles, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";

export const Route = createFileRoute("/chat")({
  head: () => ({ meta: [{ title: "Niro — Assistente" }, { name: "description", content: "Converse com o Niro, o assistente financeiro da Dravix." }] }),
  component: ChatPage,
});

type Message = { role: "user" | "assistant"; content: string };
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: any) => void) | null;
  onresult: ((event: any) => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const starters = [
  "Como começo a organizar minhas finanças?",
  "Me ajude a criar uma meta financeira.",
  "Por onde começo a estudar A Mente do Dinheiro?",
];

const NIRO_AVATAR = "/niro-avatar.webp";

function NiroAvatar({ className = "" }: { className?: string }) {
  const [src, setSrc] = useState(NIRO_AVATAR);
  return <img src={src} onError={() => setSrc("/assets/niro-avatar.png")} alt="Niro" className={`block shrink-0 object-cover ${className}`} />;
}

async function getValidSession() {
  const current = await supabase.auth.getSession();
  if (current.data.session && (current.data.session.expires_at ?? 0) > Math.floor(Date.now() / 1000) + 60) return current.data.session;
  const refreshed = await supabase.auth.refreshSession();
  return refreshed.data.session ?? null;
}

function speakNiro(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const clean = text.replace(/[*_#`]/g, "").replace(/\n+/g, ". ").trim();
  if (!clean) return;
  const utterance = new SpeechSynthesisUtterance(clean);
  utterance.lang = "pt-BR";
  utterance.rate = 1.02;
  utterance.pitch = 1.0;
  const voices = window.speechSynthesis.getVoices();
  const ptVoice = voices.find((voice) => voice.lang.toLowerCase().startsWith("pt-br")) ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("pt"));
  if (ptVoice) utterance.voice = ptVoice;
  window.speechSynthesis.speak(utterance);
}

function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Olá! Eu sou o Niro. 🦅\n\nPosso te ajudar a entender seus conteúdos, organizar suas finanças, fazer cálculos e pesquisar informações atuais na internet. O que você quer fazer hoje?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceEnabledRef = useRef(true);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    void getValidSession().then((session) => {
      if (!session) window.location.replace("/login?redirect=%2Fchat");
    });
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function toggleVoice() {
    setVoiceEnabled((enabled) => {
      const next = !enabled;
      voiceEnabledRef.current = next;
      if (!next && "speechSynthesis" in window) window.speechSynthesis.cancel();
      return next;
    });
  }

  function toggleListening() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const Recognition = typeof window !== "undefined" ? (window.SpeechRecognition ?? window.webkitSpeechRecognition) : undefined;
    if (!Recognition) {
      setMessages((current) => [...current, { role: "assistant", content: "Seu navegador não disponibilizou reconhecimento de voz. No iPhone, use o Safari e permita o acesso ao microfone." }]);
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "pt-BR";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    recognition.onerror = (event) => {
      setListening(false);
      recognitionRef.current = null;
      if (event?.error !== "aborted") setMessages((current) => [...current, { role: "assistant", content: "Não consegui ouvir você. Confira a permissão do microfone e tente novamente." }]);
    };
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) transcript += event.results[index][0]?.transcript ?? "";
      setInput(transcript.trim());
      if (event.results[event.results.length - 1]?.isFinal) {
        const finalText = transcript.trim();
        if (finalText) window.setTimeout(() => void sendMessage(finalText), 0);
      }
    };
    recognitionRef.current = recognition;
    try { recognition.start(); } catch { setListening(false); recognitionRef.current = null; }
  }

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || loading) return;
    recognitionRef.current?.stop();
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
        if (session) response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ messages: next }) });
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
      const answer = result.message ?? "Não consegui responder agora.";
      setMessages((current) => [...current, { role: "assistant", content: answer }]);
      if (voiceEnabledRef.current) speakNiro(answer);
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
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={toggleVoice} title={voiceEnabled ? "Desativar voz do Niro" : "Ativar voz do Niro"} className="flex size-9 items-center justify-center rounded-full border border-border bg-background/60 text-muted-foreground transition hover:border-primary/40 hover:text-foreground"><>{voiceEnabled ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}</></button>
          <span className="hidden items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-brand-soft sm:inline-flex"><Sparkles className="size-3" /> Online</span>
        </div>
      </header>

      <section className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-7">
        {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
          {message.role === "assistant" && <NiroAvatar className="mt-1 size-9 rounded-xl border border-primary/20 bg-black" />}
          <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border border-border bg-background/60 text-foreground"}`}>{message.content}</div>
        </div>)}
        {loading && <div className="flex gap-3"><NiroAvatar className="mt-1 size-9 rounded-xl border border-primary/20 bg-black" /><div className="rounded-2xl rounded-bl-md border border-border bg-background/60 px-4 py-3 text-sm text-muted-foreground">Pensando...</div></div>}
        {messages.length === 1 && <div className="grid gap-2 pt-2 sm:grid-cols-3">{starters.map((starter) => <button key={starter} type="button" onClick={() => void sendMessage(starter)} className="rounded-2xl border border-border bg-background/40 px-4 py-3 text-left text-xs font-medium text-muted-foreground transition hover:border-primary/30 hover:bg-primary/5 hover:text-foreground">{starter}</button>)}</div>}
      </section>

      <form onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} className="border-t border-border p-4 sm:p-5">
        <div className={`flex items-end gap-2 rounded-2xl border bg-background/60 p-2 transition focus-within:border-primary/40 ${listening ? "border-primary/70 shadow-[0_0_20px_rgba(0,102,255,0.15)]" : "border-border"}`}>
          <button type="button" onClick={toggleListening} disabled={loading} title={listening ? "Parar de ouvir" : "Falar com Niro"} className={`flex size-11 shrink-0 items-center justify-center rounded-xl transition ${listening ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" : "border border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"}`}>
            {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          </button>
          <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder={listening ? "Ouvindo você..." : "Pergunte ou fale com o Niro..."} rows={1} className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-2 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
          <button type="submit" disabled={loading || !input.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"><Send className="size-4" /></button>
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">🎙️ Toque no microfone para conversar por voz. O Niro pode responder em áudio. · O Niro fornece informações educacionais e não substitui aconselhamento financeiro profissional.</p>
      </form>
    </div>
  </main>;
}
