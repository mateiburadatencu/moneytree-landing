"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { createBrowserSupabase } from "@/lib/supabase";

interface Question {
  id: string;
  title: string;
  subtitle: string;
  options: { value: string; label: string; description: string; icon: string }[];
}

const QUESTIONS: Question[] = [
  {
    id: "experience",
    title: "How experienced are you?",
    subtitle: "This helps us tailor the technical depth of your idea.",
    options: [
      { value: "beginner", label: "Beginner", description: "New to building apps/businesses. I might use no-code tools or AI assistants.", icon: "🌱" },
      { value: "intermediate", label: "Intermediate", description: "I've built a few things. Comfortable with basic coding or tools.", icon: "🌿" },
      { value: "advanced", label: "Advanced", description: "Experienced developer or entrepreneur. Give me the full picture.", icon: "🌳" },
    ],
  },
  {
    id: "complexity",
    title: "How complex should the idea be?",
    subtitle: "Simple ideas launch faster. Complex ideas can earn more.",
    options: [
      { value: "simple", label: "Keep It Simple", description: "Weekend project. Minimal features, fast to build and launch.", icon: "⚡" },
      { value: "moderate", label: "Moderate", description: "A solid week of work. More features, more polish.", icon: "🔧" },
      { value: "ambitious", label: "Ambitious", description: "Push the 7-day limit. More moving parts, bigger potential.", icon: "🚀" },
    ],
  },
  {
    id: "outputStyle",
    title: "How should the results be presented?",
    subtitle: "Choose between a concise overview or a deep-dive document.",
    options: [
      { value: "simple", label: "Simple & Clear", description: "Straight to the point. Easy to follow, no jargon.", icon: "📋" },
      { value: "detailed", label: "Detailed & Professional", description: "In-depth analysis. Concrete numbers, market research, pro-level breakdown.", icon: "📊" },
    ],
  },
  {
    id: "goal",
    title: "What's your main goal?",
    subtitle: "We'll optimize the idea for what you're trying to achieve.",
    options: [
      { value: "side-income", label: "Side Income", description: "Something I can run alongside my job. Low maintenance, steady cash.", icon: "💰" },
      { value: "full-time", label: "Full-Time Business", description: "I want this to grow into my main thing. Scalability matters.", icon: "🏢" },
      { value: "learning", label: "Learning & Experimenting", description: "I want to build skills and see what sticks. Low risk, high learning.", icon: "🧪" },
    ],
  },
  {
    id: "audience",
    title: "Who's your target audience?",
    subtitle: "This shapes the entire direction of the idea — serious B2B tool or fun consumer app.",
    options: [
      { value: "consumers", label: "Everyday People", description: "Fun apps, lifestyle tools, games, social — things regular people would use and enjoy.", icon: "🙋" },
      { value: "creators", label: "Creators & Indie Makers", description: "Tools for YouTubers, streamers, writers, artists, and solo creators.", icon: "🎨" },
      { value: "freelancers", label: "Freelancers & Solopreneurs", description: "Productivity tools, invoicing, client management, portfolio builders.", icon: "💼" },
      { value: "businesses", label: "Small Businesses", description: "B2B tools, dashboards, internal ops, analytics — sell to companies.", icon: "🏢" },
      { value: "students", label: "Students & Young People", description: "Study tools, campus apps, budgeting, social — things students actually need.", icon: "🎓" },
      { value: "no-preference", label: "No Preference", description: "I don't care who uses it — just make it profitable.", icon: "🎯" },
    ],
  },
  {
    id: "niche",
    title: "Any preferred niche?",
    subtitle: "Pick a category or let us surprise you.",
    options: [
      { value: "no-preference", label: "Surprise Me", description: "I'm open to anything that makes money.", icon: "🎲" },
      { value: "saas", label: "SaaS / Tech Tools", description: "Software-as-a-service, browser extensions, developer tools.", icon: "💻" },
      { value: "ecommerce", label: "E-commerce", description: "Digital products, print-on-demand, niche stores.", icon: "🛒" },
      { value: "content", label: "Content & Media", description: "Newsletters, templates, courses, digital downloads.", icon: "📝" },
      { value: "services", label: "Services & Freelance", description: "Productized services, consulting, agency plays.", icon: "🤝" },
      { value: "ai", label: "AI & Automation", description: "AI wrappers, automation tools, chatbots.", icon: "🤖" },
    ],
  },
];

function OnboardingForm() {
  const searchParams = useSearchParams();
  const planId = searchParams.get("planId") || "1-idea";
  const tier = searchParams.get("tier") || "basic";
  const isFirstPurchase = searchParams.get("discount") === "1";

  const [mode, setMode] = useState<"fresh" | "expand" | null>(null);
  const [userIdea, setUserIdea] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserSupabase();
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  const allAnswered = QUESTIONS.every((q) => answers[q.id]);
  const expandReady = mode === "expand" && userIdea.trim().length >= 10;
  const canContinue = mode === "fresh" ? allAnswered : mode === "expand" ? allAnswered && expandReady : false;

  function selectOption(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  async function handleContinue() {
    if (!canContinue) return;
    setLoading(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          tier,
          userId,
          isFirstPurchase,
          preferences: {
            ...answers,
            mode,
            ...(mode === "expand" ? { userIdea: userIdea.trim() } : {}),
          },
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      alert("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const planLabel = planId === "5-ideas" ? "5 Ideas" : "1 Idea";
  const isMax = tier === "max";

  // Count total steps for progress
  const totalSteps = QUESTIONS.length + 1 + (mode === "expand" ? 1 : 0);
  const completedSteps =
    (mode ? 1 : 0) +
    (mode === "expand" && expandReady ? 1 : 0) +
    Object.keys(answers).length;

  return (
    <main className="min-h-screen">
      {/* Top bar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-zinc-800/50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-emerald-400 text-xl">🌳</span>
            <span className="font-bold text-lg">MoneyTree</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-zinc-500">
              {planLabel} &middot;{" "}
              {isMax ? (
                <span className="gradient-text font-semibold">MAX</span>
              ) : (
                <span className="text-zinc-400">Basic</span>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 pt-28 pb-16">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-5">
            <span className="text-emerald-400 text-sm font-medium">Step 1 of 2</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">
            Let&apos;s get started
          </h1>
          <p className="text-zinc-400 max-w-lg mx-auto">
            A few quick questions so our AI delivers exactly what you need. Takes 30 seconds.
          </p>
        </div>

        <div className="space-y-8">
          {/* ── Mode selection (first question) ── */}
          <div className="animate-fade-in-up">
            <div className="mb-4">
              <div className="flex items-center gap-3 mb-1">
                <span className="flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                  1
                </span>
                <h2 className="text-lg font-semibold text-white">Do you already have an idea?</h2>
              </div>
              <p className="text-sm text-zinc-500 ml-10">We can generate fresh ideas or expand on something you already have in mind.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 ml-10">
              <button
                onClick={() => setMode("fresh")}
                className={`text-left p-5 rounded-xl border transition-all ${
                  mode === "fresh"
                    ? "border-emerald-500/50 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                    : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">✨</span>
                  <span className={`font-semibold ${mode === "fresh" ? "text-emerald-400" : "text-white"}`}>
                    Generate Fresh Ideas
                  </span>
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Let our AI come up with brand new business ideas tailored to your preferences.
                </p>
              </button>

              <button
                onClick={() => setMode("expand")}
                className={`text-left p-5 rounded-xl border transition-all ${
                  mode === "expand"
                    ? "border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/30"
                    : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">💡</span>
                  <span className={`font-semibold ${mode === "expand" ? "text-amber-400" : "text-white"}`}>
                    I Already Have an Idea
                  </span>
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Describe your idea and our AI will expand it into a full business blueprint with all the details.
                </p>
              </button>
            </div>
          </div>

          {/* ── User idea textarea (only for expand mode) ── */}
          {mode === "expand" && (
            <div className="animate-fade-in-up" style={{ animationDelay: "0.08s" }}>
              <div className="mb-4">
                <div className="flex items-center gap-3 mb-1">
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/15 text-amber-400 text-xs font-bold">
                    2
                  </span>
                  <h2 className="text-lg font-semibold text-white">Describe your idea</h2>
                </div>
                <p className="text-sm text-zinc-500 ml-10">Write as much or as little as you want. Even a single sentence works — our AI will do the heavy lifting.</p>
              </div>

              <div className="ml-10">
                <textarea
                  value={userIdea}
                  onChange={(e) => setUserIdea(e.target.value)}
                  placeholder="e.g. A Chrome extension that summarizes YouTube videos into bullet points and lets you save them to a personal dashboard..."
                  rows={5}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 transition-colors resize-none leading-relaxed"
                />
                <div className="flex items-center justify-between mt-2">
                  <p className="text-[11px] text-zinc-600">
                    {userIdea.trim().length < 10 && userIdea.trim().length > 0
                      ? "Keep going — at least 10 characters"
                      : ""}
                  </p>
                  <p className="text-[11px] text-zinc-600">{userIdea.trim().length} characters</p>
                </div>
              </div>
            </div>
          )}

          {/* ── Preference questions (shown after mode is selected) ── */}
          {mode && QUESTIONS.map((question, qIndex) => {
            const questionNumber = mode === "expand" ? qIndex + 3 : qIndex + 2;
            return (
              <div
                key={question.id}
                className="animate-fade-in-up"
                style={{ animationDelay: `${(qIndex + (mode === "expand" ? 2 : 1)) * 0.08}s` }}
              >
                <div className="mb-4">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                      {questionNumber}
                    </span>
                    <h2 className="text-lg font-semibold text-white">{question.title}</h2>
                  </div>
                  <p className="text-sm text-zinc-500 ml-10">{question.subtitle}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 ml-10">
                  {question.options.map((option) => {
                    const selected = answers[question.id] === option.value;
                    return (
                      <button
                        key={option.value}
                        onClick={() => selectOption(question.id, option.value)}
                        className={`text-left p-4 rounded-xl border transition-all ${
                          selected
                            ? "border-emerald-500/50 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                            : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                        }`}
                      >
                        <div className="flex items-center gap-3 mb-1.5">
                          <span className="text-lg">{option.icon}</span>
                          <span className={`font-semibold text-sm ${selected ? "text-emerald-400" : "text-white"}`}>
                            {option.label}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 leading-relaxed">{option.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Progress + Continue */}
        <div className="mt-12 sticky bottom-0 pb-6 pt-4 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a] to-transparent">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-zinc-500">
              {completedSteps} of {totalSteps} answered
            </p>
            <div className="flex gap-1.5">
              {/* Mode dot */}
              <div className={`h-1.5 w-8 rounded-full transition-colors ${mode ? "bg-emerald-500" : "bg-zinc-800"}`} />
              {/* Expand idea dot */}
              {mode === "expand" && (
                <div className={`h-1.5 w-8 rounded-full transition-colors ${expandReady ? "bg-amber-500" : "bg-zinc-800"}`} />
              )}
              {/* Question dots */}
              {QUESTIONS.map((q) => (
                <div
                  key={q.id}
                  className={`h-1.5 w-8 rounded-full transition-colors ${
                    answers[q.id] ? "bg-emerald-500" : "bg-zinc-800"
                  }`}
                />
              ))}
            </div>
          </div>
          <button
            onClick={handleContinue}
            disabled={!canContinue || loading}
            className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-lg rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-emerald-500/20"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Redirecting to payment...
              </span>
            ) : (
              "Continue to Payment →"
            )}
          </button>
          <p className="text-center text-xs text-zinc-600 mt-3">
            You&apos;ll be taken to Stripe for secure payment
          </p>
        </div>
      </div>
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense>
      <OnboardingForm />
    </Suspense>
  );
}
