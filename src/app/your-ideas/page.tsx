"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Idea {
  id: string;
  title: string;
  content: string;
  tier: string;
  created_at: string;
}

function boldify(s: string): string {
  return s.replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>');
}

function IdeaModal({ idea, onClose }: { idea: Idea; onClose: () => void }) {
  const sections = parseSections(idea.content);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-10 pb-10 px-4 overflow-y-auto">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-zinc-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              {idea.tier === "max" && (
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full text-white" style={{ background: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)" }}>
                  MAX
                </span>
              )}
              <span className="text-xs text-zinc-500">
                {new Date(idea.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">{idea.title}</h2>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Sections */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {sections.map((section, i) => (
            <div key={i}>
              <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-2">
                {section.heading}
              </h3>
              <div className="text-sm text-zinc-300 leading-relaxed space-y-1.5">
                {section.body.split("\n").filter((l) => l.trim()).map((line, j) => (
                  <p key={j} dangerouslySetInnerHTML={{ __html: boldify(line) }} />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-zinc-800">
          <CopyButton text={idea.content} />
          <button onClick={onClose} className="px-5 py-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 transition-all"
    >
      {copied ? (
        <>
          <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          Copied!
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
          Copy All
        </>
      )}
    </button>
  );
}

function parseSections(md: string): { heading: string; body: string }[] {
  const lines = md.split("\n");
  const sections: { heading: string; body: string }[] = [];
  let currentHeading = "";
  let currentBody: string[] = [];

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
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
  return sections;
}

function getPreview(content: string): string {
  const conceptMatch = content.match(/## The Concept\n([\s\S]*?)(?=\n##|$)/);
  if (conceptMatch) {
    const text = conceptMatch[1].trim();
    return text.length > 150 ? text.slice(0, 150) + "..." : text;
  }
  return "";
}

export default function YourIdeasPage() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);

  useEffect(() => {
    fetch("/api/my-ideas")
      .then((r) => r.json())
      .then((data) => setIdeas(data.ideas || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-zinc-800/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-emerald-400 text-xl">🌳</span>
            <span className="font-bold text-lg">MoneyTree</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/#pricing" className="text-sm text-zinc-400 hover:text-white transition-colors">
              Get More Ideas
            </Link>
          </div>
        </div>
      </nav>

      <main className="min-h-screen pt-24 pb-16 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="mb-10">
          <h1 className="text-3xl font-bold mb-2">Your Ideas</h1>
          <p className="text-zinc-400">
            All the business ideas generated for your account. Click any idea to view the full blueprint.
          </p>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 rounded-full border-4 border-zinc-800 border-t-emerald-500 animate-spin" />
          </div>
        )}

        {!loading && ideas.length === 0 && (
          <div className="text-center py-20">
            <div className="w-20 h-20 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto mb-5">
              <span className="text-3xl">💡</span>
            </div>
            <h2 className="text-xl font-semibold mb-2">No ideas yet</h2>
            <p className="text-zinc-500 mb-6 max-w-sm mx-auto">
              You haven&apos;t generated any ideas yet. Purchase a plan to get your first business blueprint.
            </p>
            <Link
              href="/#pricing"
              className="inline-block px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl transition-all"
            >
              Get Your First Idea
            </Link>
          </div>
        )}

        {!loading && ideas.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ideas.map((idea) => (
              <button
                key={idea.id}
                onClick={() => setSelectedIdea(idea)}
                className="text-left p-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 hover:border-zinc-700 hover:bg-zinc-900 transition-all group"
              >
                <div className="flex items-center gap-2 mb-3">
                  {idea.tier === "max" ? (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full text-white" style={{ background: "linear-gradient(135deg, #f58529, #dd2a7b, #8134af, #515bd4)" }}>
                      MAX
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
                      BASIC
                    </span>
                  )}
                  <span className="text-[11px] text-zinc-600">
                    {new Date(idea.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
                <h3 className="font-semibold text-white group-hover:text-emerald-400 transition-colors mb-2 line-clamp-2">
                  {idea.title}
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed line-clamp-3">
                  {getPreview(idea.content)}
                </p>
              </button>
            ))}
          </div>
        )}
      </main>

      {selectedIdea && (
        <IdeaModal idea={selectedIdea} onClose={() => setSelectedIdea(null)} />
      )}
    </>
  );
}
