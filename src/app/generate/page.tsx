"use client";

import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserSupabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

/* ── Section config: maps markdown H2 headings to icons and accent colors ── */
const SECTION_META: Record<string, { icon: string; accent: string; label: string }> = {
  "the concept":       { icon: "💡", accent: "from-amber-500/20 to-amber-500/5",    label: "The Concept" },
  "why it works":      { icon: "✅", accent: "from-emerald-500/20 to-emerald-500/5", label: "Why It Works" },
  "who pays":          { icon: "🎯", accent: "from-blue-500/20 to-blue-500/5",      label: "Who Pays" },
  "how you build it in 7 days": { icon: "📅", accent: "from-violet-500/20 to-violet-500/5", label: "7-Day Build Plan" },
  "how to get first 10 customers": { icon: "🚀", accent: "from-pink-500/20 to-pink-500/5", label: "First 10 Customers" },
  "monetization plan": { icon: "💰", accent: "from-yellow-500/20 to-yellow-500/5",  label: "Monetization Plan" },
  "realistic revenue estimate": { icon: "📊", accent: "from-cyan-500/20 to-cyan-500/5", label: "Revenue Estimate" },
  "risks and why it might fail": { icon: "⚠️", accent: "from-red-500/20 to-red-500/5", label: "Risks & Pitfalls" },
  "market validation":   { icon: "📈", accent: "from-teal-500/20 to-teal-500/5",    label: "Market Validation" },
  "tech stack recommendation": { icon: "🛠️", accent: "from-orange-500/20 to-orange-500/5", label: "Tech Stack" },
  "how to scale to 100": { icon: "📐", accent: "from-sky-500/20 to-sky-500/5",      label: "Scale to 100 Customers" },
  "competitive advantage": { icon: "🏆", accent: "from-amber-500/20 to-amber-500/5", label: "Competitive Advantage" },
  "prompt for ai tools": { icon: "🤖", accent: "from-indigo-500/20 to-indigo-500/5", label: "Prompt for AI Tools" },
};

function getSectionMeta(heading: string) {
  const key = heading.toLowerCase().trim();
  for (const [match, meta] of Object.entries(SECTION_META)) {
    if (key.includes(match)) return meta;
  }
  return { icon: "📌", accent: "from-zinc-500/20 to-zinc-500/5", label: heading };
}

/* ── Copy button ── */
function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-800/80 hover:bg-zinc-700 border border-zinc-700/50 hover:border-zinc-600 transition-all"
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          Copied!
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
          {label || "Copy"}
        </>
      )}
    </button>
  );
}

/* ── Loading ── */
function LoadingAnimation() {
  const tips = [
    "Analyzing market opportunities...",
    "Filtering for simplicity...",
    "Building your 7-day plan...",
    "Estimating realistic revenue...",
    "Identifying target customers...",
  ];
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [tips.length]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-8">
      <div className="relative">
        <div className="w-20 h-20 rounded-full border-4 border-zinc-800 border-t-emerald-500 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl">🌳</span>
        </div>
      </div>
      <div className="text-center space-y-3">
        <p className="text-xl font-semibold">Crafting your blueprint...</p>
        <p className="text-sm text-zinc-500 h-5 transition-all duration-300">
          {tips[tipIndex]}
        </p>
      </div>
      <div className="flex gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-glow"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}

/* ── Parse a single idea's markdown into structured sections ── */
interface IdeaSection {
  heading: string;
  body: string;
}

function parseIdea(md: string): { title: string; sections: IdeaSection[] } {
  const lines = md.split("\n");
  let title = "Your Idea";
  const sections: IdeaSection[] = [];
  let currentHeading = "";
  let currentBody: string[] = [];

  for (const line of lines) {
    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^##\s+(.+)$/);

    if (h1) {
      title = h1[1].trim();
      continue;
    }
    if (h2) {
      if (currentHeading) {
        sections.push({ heading: currentHeading, body: currentBody.join("\n").trim() });
      }
      currentHeading = h2[1].trim();
      currentBody = [];
      continue;
    }
    if (currentHeading) {
      currentBody.push(line);
    }
  }
  if (currentHeading) {
    sections.push({ heading: currentHeading, body: currentBody.join("\n").trim() });
  }

  return { title, sections };
}

/* ── Render body text with basic formatting ── */
function RenderBody({ text }: { text: string }) {
  const lines = text.split("\n").filter((l) => l.trim());
  const isList = lines.every((l) => l.trim().startsWith("- ") || l.trim().match(/^\d+\./));

  if (isList) {
    return (
      <ul className="space-y-2">
        {lines.map((line, i) => {
          const clean = line.replace(/^[-\d.]+\s*/, "");
          return (
            <li key={i} className="flex items-start gap-2.5 text-sm text-zinc-300 leading-relaxed">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500/60 shrink-0" />
              <span dangerouslySetInnerHTML={{ __html: boldify(clean) }} />
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="space-y-2">
      {lines.map((line, i) => (
        <p key={i} className="text-sm text-zinc-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: boldify(line) }} />
      ))}
    </div>
  );
}

function boldify(s: string): string {
  return s.replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>');
}

/* ── Revenue card with visual breakdown ── */
interface RevenuePeriod {
  label: string;
  amount: string;
  detail: string;
}

function parseRevenue(body: string): { periods: RevenuePeriod[]; footnote: string | null } {
  const lines = body.split("\n").filter((l) => l.trim());
  const periods: RevenuePeriod[] = [];
  let footnote: string | null = null;

  for (const line of lines) {
    const clean = line.replace(/^[-*]\s*/, "").trim();

    // Match "**Month X:** €amount/month — explanation" or similar patterns
    const match = clean.match(/\*\*(.+?)\*\*:?\s*€([\d,.]+)\s*\/month\s*[—–-]\s*(.+)/i);
    if (match) {
      periods.push({ label: match[1].trim(), amount: `€${match[2].trim()}`, detail: match[3].trim() });
      continue;
    }

    // Fallback: "**Month X:** €amount — explanation" (no "/month")
    const fallback = clean.match(/\*\*(.+?)\*\*:?\s*€([\d,.]+)\s*[—–-]\s*(.+)/i);
    if (fallback) {
      periods.push({ label: fallback[1].trim(), amount: `€${fallback[2].trim()}`, detail: fallback[3].trim() });
      continue;
    }

    // Assumptions line
    if (clean.toLowerCase().includes("assumption")) {
      footnote = clean.replace(/\*\*Assumptions?\*\*:?\s*/i, "").trim();
    }
  }

  return { periods, footnote };
}

function RevenueCard({ section, index }: { section: IdeaSection; index: number }) {
  const { periods, footnote } = parseRevenue(section.body);

  // If parsing failed, fall back to default rendering
  if (periods.length === 0) {
    return (
      <div className="animate-fade-in-up sm:col-span-2" style={{ animationDelay: `${index * 0.08}s` }}>
        <div className="rounded-xl border border-zinc-800/80 bg-gradient-to-br from-cyan-500/20 to-cyan-500/5 p-5 hover:border-zinc-700/80 transition-all">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-lg">📊</span>
            <h3 className="font-semibold text-white text-sm uppercase tracking-wider">Revenue Estimate</h3>
          </div>
          <RenderBody text={section.body} />
        </div>
      </div>
    );
  }

  const accentColors = [
    { border: "border-cyan-500/30", bg: "bg-cyan-500/10", text: "text-cyan-400", glow: "shadow-cyan-500/10" },
    { border: "border-emerald-500/30", bg: "bg-emerald-500/10", text: "text-emerald-400", glow: "shadow-emerald-500/10" },
    { border: "border-amber-500/30", bg: "bg-amber-500/10", text: "text-amber-400", glow: "shadow-amber-500/10" },
    { border: "border-violet-500/30", bg: "bg-violet-500/10", text: "text-violet-400", glow: "shadow-violet-500/10" },
  ];

  return (
    <div className="animate-fade-in-up sm:col-span-2" style={{ animationDelay: `${index * 0.08}s` }}>
      <div className="rounded-xl border border-zinc-800/80 bg-gradient-to-br from-cyan-500/15 to-cyan-500/5 p-5 hover:border-zinc-700/80 transition-all">
        <div className="flex items-center gap-3 mb-5">
          <span className="text-lg">📊</span>
          <h3 className="font-semibold text-white text-sm uppercase tracking-wider">Revenue Estimate</h3>
        </div>

        {/* Revenue timeline */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {periods.map((period, i) => {
            const color = accentColors[i % accentColors.length];
            return (
              <div
                key={i}
                className={`relative rounded-xl border ${color.border} ${color.bg} p-4 shadow-lg ${color.glow}`}
              >
                <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-2">{period.label}</p>
                <p className={`text-2xl font-bold ${color.text} mb-1.5`}>{period.amount}</p>
                <p className="text-[11px] text-zinc-500 leading-snug">{period.detail}</p>
                {i < periods.length - 1 && (
                  <div className="hidden sm:flex absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-4 h-4 rounded-full bg-zinc-800 border border-zinc-700 items-center justify-center">
                    <svg className="w-2.5 h-2.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {footnote && (
          <p className="mt-4 text-[11px] text-zinc-600 italic border-t border-zinc-800/50 pt-3">
            {footnote}
          </p>
        )}
      </div>
    </div>
  );
}

/* ── Section card ── */
function SectionCard({ section, index }: { section: IdeaSection; index: number }) {
  const meta = getSectionMeta(section.heading);
  const isPrompt = section.heading.toLowerCase().includes("prompt for ai tools");
  const isRevenue = section.heading.toLowerCase().includes("revenue");

  if (isPrompt) {
    return <PromptCard section={section} index={index} />;
  }

  if (isRevenue) {
    return <RevenueCard section={section} index={index} />;
  }

  return (
    <div
      className="animate-fade-in-up"
      style={{ animationDelay: `${index * 0.08}s` }}
    >
      <div className={`rounded-xl border border-zinc-800/80 bg-gradient-to-br ${meta.accent} p-5 hover:border-zinc-700/80 transition-all`}>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-lg">{meta.icon}</span>
          <h3 className="font-semibold text-white text-sm uppercase tracking-wider">{meta.label}</h3>
        </div>
        <RenderBody text={section.body} />
      </div>
    </div>
  );
}

/* ── Special prompt card ── */
function PromptCard({ section, index }: { section: IdeaSection; index: number }) {
  return (
    <div
      className="animate-fade-in-up sm:col-span-2"
      style={{ animationDelay: `${index * 0.08}s` }}
    >
      <div className="rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 to-indigo-500/5 p-5 hover:border-indigo-500/50 transition-all">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/20 flex items-center justify-center">
              <span className="text-base">🤖</span>
            </div>
            <div>
              <h3 className="font-semibold text-white text-sm uppercase tracking-wider">Prompt for AI Tools</h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">Paste into Cursor, Bolt, Lovable, or Replit Agent</p>
            </div>
          </div>
          <CopyButton text={section.body} label="Copy Prompt" />
        </div>
        <div className="rounded-lg bg-black/40 border border-zinc-800 p-4 font-[family-name:var(--font-geist-mono)]">
          <p className="text-sm text-indigo-200/90 leading-relaxed whitespace-pre-wrap">{section.body}</p>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {["Cursor", "Bolt", "Lovable", "Replit Agent", "v0"].map((tool) => (
            <span key={tool} className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
              {tool}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Chat Panel ── */
interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function ChatPanel({ sessionId, isMax }: { sessionId: string; isMax: boolean }) {
  const [unlocked, setUnlocked] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [checking, setChecking] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();

  useEffect(() => {
    async function checkStatus() {
      try {
        const chatParam = searchParams.get("chat");
        const res = await fetch("/api/chat-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        const data = await res.json();

        if (data.unlocked || chatParam === "1") {
          setUnlocked(true);
          if (chatParam === "1" && !data.unlocked) {
            // Webhook may not have fired yet — poll briefly
            for (let i = 0; i < 5; i++) {
              await new Promise((r) => setTimeout(r, 1500));
              const retry = await fetch("/api/chat-status", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sessionId }),
              });
              const retryData = await retry.json();
              if (retryData.unlocked) break;
            }
            setUnlocked(true);
          }
        }
      } catch {
        // Silent fail
      } finally {
        setChecking(false);
      }
    }
    checkStatus();
  }, [sessionId, searchParams]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!isMax) return null;
  if (checking) return null;

  async function handleUnlock() {
    setUnlocking(true);
    try {
      const res = await fetch("/api/checkout-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else if (data.error === "Chat already unlocked") {
        setUnlocked(true);
      }
    } catch {
      alert("Something went wrong.");
    } finally {
      setUnlocking(false);
    }
  }

  async function handleSend() {
    if (!input.trim() || sending) return;

    const userMsg: ChatMessage = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: userMsg.content,
          history: messages,
        }),
      });

      const data = await res.json();
      if (data.reply) {
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.error || "Failed to get response." },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Something went wrong. Try again." },
      ]);
    } finally {
      setSending(false);
    }
  }

  // Locked state
  if (!unlocked) {
    return (
      <div className="mt-6 gradient-ring rounded-2xl">
        <div className="rounded-2xl bg-zinc-900/95 p-6 text-center">
          <div className="w-14 h-14 rounded-xl mx-auto mb-4 flex items-center justify-center" style={{ background: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)" }}>
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="font-bold text-lg mb-1">Talk to an AI Advisor</h3>
          <p className="text-sm text-zinc-400 mb-4 max-w-sm mx-auto">
            Ask questions, refine the concept, explore variations, or get tactical advice about this idea from GPT-5.2.
          </p>
          <button
            onClick={handleUnlock}
            disabled={unlocking}
            className="px-6 py-3 rounded-xl text-white font-bold transition-all hover:opacity-90 disabled:opacity-50"
            style={{ background: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)" }}
          >
            {unlocking ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Redirecting...
              </span>
            ) : (
              "Unlock Chat — €2.99"
            )}
          </button>
          <p className="text-[11px] text-zinc-600 mt-3">One-time payment of €2.99 &middot; 50 messages &middot; GPT-5.2</p>
        </div>
      </div>
    );
  }

  // Unlocked state — chat interface
  return (
    <div className="mt-6 gradient-ring rounded-2xl">
      <div className="rounded-2xl bg-zinc-900/95 overflow-hidden">
        {/* Chat header */}
        <div className="px-5 py-3 border-b border-zinc-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)" }}>
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">AI Business Advisor</p>
            <p className="text-[11px] text-zinc-500">Powered by GPT-5.2 &middot; {50 - messages.filter((m) => m.role === "user").length} messages left</p>
          </div>
        </div>

        {/* Messages */}
        <div className="h-80 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <p className="text-zinc-500 text-sm mb-3">Ask anything about your idea</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "How do I validate this idea fast?",
                  "What's the best tech stack?",
                  "How should I price this?",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setInput(suggestion)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-600 transition-all"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-zinc-800 text-zinc-200 rounded-br-md"
                    : "bg-indigo-500/10 border border-indigo-500/20 text-zinc-300 rounded-bl-md"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse-glow" style={{ animationDelay: `${i * 0.2}s` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-zinc-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this idea..."
              disabled={sending}
              className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="px-4 py-2.5 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-30"
              style={{ background: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)" }}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ── Full idea card (single idea view) ── */
function IdeaCard({ content, index, sessionId, isMax }: { content: string; index: number; sessionId: string; isMax: boolean }) {
  const { title, sections } = parseIdea(content);

  return (
    <div className="animate-fade-in-up rounded-2xl border border-zinc-800 bg-zinc-900/70 overflow-hidden">
      {/* Header */}
      <div className="p-6 sm:p-8 border-b border-zinc-800/50">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center animate-count-pulse">
              <span className="text-emerald-400 font-bold text-lg">#{index + 1}</span>
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">{title}</h2>
              <p className="text-xs text-zinc-500 mt-1">
                {sections.length} sections &middot; full 7-day blueprint
              </p>
            </div>
          </div>
          <CopyButton text={content} label="Copy All" />
        </div>

        {/* Quick tags */}
        <div className="flex flex-wrap gap-2 mt-4">
          {["7-Day Build", "Solo Founder", "AI-Friendly", "Day-1 Revenue"].map((tag) => (
            <span key={tag} className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-zinc-800 border border-zinc-700/50 text-zinc-400">
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Sections grid */}
      <div className="p-6 sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          {sections.map((section, i) => (
            <SectionCard key={i} section={section} index={i} />
          ))}
        </div>

        {/* Chat panel for MAX users */}
        <ChatPanel sessionId={sessionId} isMax={isMax} />
      </div>
    </div>
  );
}

/* ── Tab bar for multiple ideas ── */
function IdeaTabs({ ideas, activeIndex, onSelect }: { ideas: string[]; activeIndex: number; onSelect: (i: number) => void }) {
  const titles = ideas.map((md) => parseIdea(md).title);

  return (
    <div className="mb-6 animate-fade-in-up" style={{ animationDelay: "0.12s" }}>
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {titles.map((title, i) => (
          <button
            key={i}
            onClick={() => onSelect(i)}
            className={`flex items-center gap-2.5 shrink-0 px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
              i === activeIndex
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20"
                : "border-zinc-800 bg-zinc-900/50 text-zinc-400 hover:border-zinc-700 hover:text-zinc-300"
            }`}
          >
            <span className={`flex items-center justify-center w-6 h-6 rounded-lg text-xs font-bold ${
              i === activeIndex ? "bg-emerald-500/20 text-emerald-400" : "bg-zinc-800 text-zinc-500"
            }`}>
              {i + 1}
            </span>
            <span className="max-w-[160px] truncate">{title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Rating panel ── */
function RatingPanel({ sessionId }: { sessionId: string }) {
  const [rating, setRating] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(`/api/review?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.review) {
          setRating(data.review.rating);
          setReviewText(data.review.review_text || "");
          setSubmitted(true);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [sessionId]);

  async function handleSubmit() {
    if (rating === 0 || submitting) return;
    setSubmitting(true);
    try {
      await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, rating, reviewText: reviewText.trim() || null }),
      });
      setSubmitted(true);
    } catch {
      // silent
    } finally {
      setSubmitting(false);
    }
  }

  if (!loaded) return null;

  return (
    <div className="mt-10 animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-8">
        {submitted ? (
          <div className="text-center">
            <div className="flex justify-center gap-1.5 mb-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <svg
                  key={star}
                  className={`w-7 h-7 ${star <= rating ? "text-amber-400" : "text-zinc-700"}`}
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              ))}
            </div>
            <p className="text-emerald-400 font-medium text-sm mb-1">Thanks for your feedback!</p>
            {reviewText && (
              <p className="text-zinc-500 text-xs italic">&ldquo;{reviewText}&rdquo;</p>
            )}
            <button
              onClick={() => setSubmitted(false)}
              className="mt-3 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              Edit review
            </button>
          </div>
        ) : (
          <>
            <div className="text-center mb-5">
              <h3 className="font-semibold text-white text-lg mb-1">Rate this generation</h3>
              <p className="text-sm text-zinc-500">How useful were these ideas? Your feedback helps us improve.</p>
            </div>

            {/* Stars */}
            <div className="flex justify-center gap-2 mb-5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onMouseEnter={() => setHoveredStar(star)}
                  onMouseLeave={() => setHoveredStar(0)}
                  onClick={() => setRating(star)}
                  className="transition-transform hover:scale-110"
                >
                  <svg
                    className={`w-10 h-10 transition-colors ${
                      star <= (hoveredStar || rating) ? "text-amber-400" : "text-zinc-700 hover:text-zinc-600"
                    }`}
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                </button>
              ))}
            </div>

            {/* Labels */}
            {rating > 0 && (
              <p className="text-center text-sm font-medium text-amber-400 mb-4">
                {["", "Not useful", "Below average", "Decent", "Great ideas!", "Absolutely amazing!"][rating]}
              </p>
            )}

            {/* Optional text review */}
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Optional: tell us what you liked or what could be better..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 transition-colors resize-none mb-4"
            />

            <button
              onClick={handleSubmit}
              disabled={rating === 0 || submitting}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black font-semibold rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Main generate logic ── */
function GenerateContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const [ideas, setIdeas] = useState<string[]>([]);
  const [tier, setTier] = useState<string>("basic");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const calledRef = useRef(false);

  const generate = useCallback(async () => {
    if (calledRef.current) return;
    calledRef.current = true;

    if (!sessionId) {
      setError("No payment session found. Please purchase a plan first.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to generate ideas.");
        setLoading(false);
        return;
      }

      const data = await res.json();

      if (data.tier) setTier(data.tier);

      const split = data.ideas
        .split(/\n---\n/)
        .map((s: string) => s.trim())
        .filter((s: string) => s.length > 0);

      setIdeas(split);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    generate();
  }, [generate]);

  if (loading) return <LoadingAnimation />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-5">
        <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <svg className="w-9 h-9 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <div className="text-center">
          <p className="text-lg font-medium mb-1">Something went wrong</p>
          <p className="text-zinc-500 text-sm max-w-md">{error}</p>
        </div>
        <a href="/" className="mt-2 px-6 py-2.5 rounded-xl bg-emerald-500 text-black font-semibold hover:bg-emerald-400 transition-colors">
          Back to Home
        </a>
      </div>
    );
  }

  const isMax = tier === "max";

  return (
    <>
      {/* Success header */}
      <div className="text-center mb-10 animate-fade-in-up">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-5">
          <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          <span className="text-emerald-400 text-sm font-medium">Payment confirmed</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold mb-3">
          Your Blueprint{ideas.length > 1 ? "s Are" : " Is"} Ready
        </h1>
        <p className="text-zinc-400 max-w-lg mx-auto">
          {ideas.length === 1
            ? "Here's your actionable business idea with a complete 7-day build plan. Copy it, bookmark it, and start building today."
            : `Here are ${ideas.length} unique business ideas, each with a full blueprint. Pick the one that excites you most and start building today.`}
        </p>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mb-8 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        {[
          { value: ideas.length.toString(), label: ideas.length === 1 ? "Idea" : "Ideas", icon: "💡" },
          { value: "10", label: "Sections Each", icon: "📋" },
          { value: "7", label: "Days to Build", icon: "⚡" },
        ].map((stat) => (
          <div key={stat.label} className="text-center p-4 rounded-xl bg-zinc-900/80 border border-zinc-800">
            <span className="text-lg block mb-1">{stat.icon}</span>
            <div className="text-xl font-bold text-white">{stat.value}</div>
            <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Ideas */}
      {ideas.length > 1 ? (
        <>
          <IdeaTabs ideas={ideas} activeIndex={activeTab} onSelect={setActiveTab} />
          <IdeaCard
            key={activeTab}
            content={ideas[activeTab]}
            index={activeTab}
            sessionId={sessionId!}
            isMax={isMax}
          />
        </>
      ) : (
        <IdeaCard content={ideas[0]} index={0} sessionId={sessionId!} isMax={isMax} />
      )}

      {/* Rating */}
      <RatingPanel sessionId={sessionId!} />

      {/* Bottom CTA */}
      <div className="mt-8 text-center animate-fade-in-up" style={{ animationDelay: "0.5s" }}>
        <div className="p-8 rounded-2xl border border-zinc-800 bg-zinc-900/50">
          <p className="text-lg font-semibold mb-2">Want more ideas?</p>
          <p className="text-sm text-zinc-500 mb-5">
            Every generation is unique. Get a fresh batch of actionable blueprints.
          </p>
          <Link
            href="/#pricing"
            className="inline-block px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-all hover:shadow-lg hover:shadow-emerald-500/20"
          >
            Get More Ideas
          </Link>
        </div>
      </div>
    </>
  );
}

/* ── Navbar ── */
function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const supabase = createBrowserSupabase();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-zinc-800/50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-emerald-400 text-xl">🌳</span>
          <span className="font-bold text-lg">MoneyTree</span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <Link href="/" className="text-sm text-zinc-400 hover:text-white transition-colors">Home</Link>
          <Link href="/#pricing" className="text-sm text-zinc-400 hover:text-white transition-colors">Get More Ideas</Link>
          <Link href="/#faq" className="text-sm text-zinc-400 hover:text-white transition-colors">FAQ</Link>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link href="/your-ideas" className="text-sm text-zinc-300 hover:text-white px-4 py-2 transition-colors">
                Your Ideas
              </Link>
              <button onClick={handleSignOut} className="text-sm text-zinc-500 hover:text-zinc-300 px-4 py-2 transition-colors">
                Sign Out
              </button>
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                <span className="text-emerald-400 text-xs font-bold">
                  {(user.user_metadata?.full_name?.[0] || user.email?.[0] || "U").toUpperCase()}
                </span>
              </div>
            </>
          ) : (
            <>
              <Link href="/signin" className="text-sm text-zinc-300 hover:text-white px-4 py-2 transition-colors">
                Sign In
              </Link>
              <Link href="/signup" className="text-sm bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-4 py-2 rounded-lg transition-colors">
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 text-zinc-400">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {mobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-[#0a0a0a]/95 backdrop-blur-lg">
          <div className="px-4 py-4 space-y-3">
            <Link href="/" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-400 hover:text-white">Home</Link>
            <Link href="/#pricing" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-400 hover:text-white">Get More Ideas</Link>
            <Link href="/#faq" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-400 hover:text-white">FAQ</Link>
            <hr className="border-zinc-800" />
            {user ? (
              <>
                <Link href="/your-ideas" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-300 hover:text-white">Your Ideas</Link>
                <button onClick={() => { handleSignOut(); setMobileMenuOpen(false); }} className="block w-full text-left text-sm text-zinc-500 hover:text-white">Sign Out</button>
              </>
            ) : (
              <>
                <Link href="/signin" className="block text-sm text-zinc-300 hover:text-white">Sign In</Link>
                <Link href="/signup" className="block text-sm bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-4 py-2 rounded-lg text-center">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default function GeneratePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen max-w-3xl mx-auto px-4 pt-24 pb-12 sm:pt-28 sm:pb-16">
        <Suspense fallback={<LoadingAnimation />}>
          <GenerateContent />
        </Suspense>
      </main>
    </>
  );
}
