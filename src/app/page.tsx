"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

const PLANS = [
  {
    id: "1-idea",
    name: "1 Idea",
    price: { basic: "€2.99", max: "€4.99" },
    discountPrice: { basic: "€0.99", max: "€1.99" },
    description: {
      basic: "One detailed, actionable business idea with a full week plan.",
      max: "One deeply researched idea with market validation, scaling strategy, and detailed AI coding prompt.",
    },
    popular: false,
  },
  {
    id: "5-ideas",
    name: "5 Ideas",
    price: { basic: "€9.99", max: "€14.99" },
    discountPrice: { basic: "€2.99", max: "€4.99" },
    description: {
      basic: "Five unique ideas so you can pick the one that fits you best.",
      max: "Five premium ideas with competitive analysis, tech stack picks, and full scaling roadmaps.",
    },
    popular: true,
  },
];

const FAQS = [
  {
    q: "What kind of ideas will I get?",
    a: "You'll receive practical, simple business or app ideas that a single person can build in 7 days. Each idea comes with a day-by-day build plan, monetization strategy, target audience, and realistic revenue estimates. No pie-in-the-sky thinking — just actionable plans.",
  },
  {
    q: "Do I need to be a developer?",
    a: "Not necessarily. Many of the ideas are AI-friendly, meaning you can use no-code tools or AI assistants to build them. Some ideas are non-technical entirely — like service businesses, content products, or community plays.",
  },
  {
    q: "What if I don't like the idea I get?",
    a: "The 5-idea plan gives you variety across different categories and approaches. If you pick the single idea plan, it's a one-shot generation — but each idea is crafted to be genuinely viable. We don't do refunds, but we stand behind the quality.",
  },
  {
    q: "How is this different from asking ChatGPT directly?",
    a: "Our system prompt is carefully engineered to enforce realism: no hype, conservative revenue estimates, honest risk assessments, and a structured week plan. We've tuned the output to filter out the noise you'd get from a generic AI prompt.",
  },
  {
    q: "Can I use the idea commercially?",
    a: "Absolutely. The ideas are yours to build, launch, and profit from. No attribution needed, no licensing restrictions. Go make money.",
  },
  {
    q: "Is my payment secure?",
    a: "Yes. All payments are processed through Stripe, a PCI-compliant payment processor trusted by millions of businesses worldwide. We never see or store your card details.",
  },
];

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [tier, setTier] = useState<"basic" | "max">("basic");
  const [user, setUser] = useState<User | null>(null);
  const [isFirstPurchase, setIsFirstPurchase] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const supabase = createBrowserSupabase();
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    fetch("/api/first-purchase")
      .then((r) => r.json())
      .then((data) => setIsFirstPurchase(data.isFirstPurchase ?? true))
      .catch(() => setIsFirstPurchase(true));
  }, [user]);

  async function handleSignOut() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    setUser(null);
    router.refresh();
  }

  function handleCheckout(planId: string) {
    router.push(`/onboarding?planId=${planId}&tier=${tier}${isFirstPurchase ? "&discount=1" : ""}`);
  }

  return (
    <>
      {/* ── Navbar ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-zinc-800/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-emerald-400 text-xl">🌳</span>
            <span className="font-bold text-lg">MoneyTree</span>
          </Link>

          <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            <a href="#about" className="text-sm text-zinc-400 hover:text-white transition-colors">About</a>
            <a href="#features" className="text-sm text-zinc-400 hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="text-sm text-zinc-400 hover:text-white transition-colors">Pricing</a>
            <a href="#faq" className="text-sm text-zinc-400 hover:text-white transition-colors">FAQ</a>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <Link
                  href="/your-ideas"
                  className="text-sm text-zinc-300 hover:text-white px-4 py-2 transition-colors"
                >
                  Your Ideas
                </Link>
                <button
                  onClick={handleSignOut}
                  className="text-sm text-zinc-500 hover:text-zinc-300 px-4 py-2 transition-colors"
                >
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
                <Link
                  href="/signin"
                  className="text-sm text-zinc-300 hover:text-white px-4 py-2 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="text-sm bg-emerald-500 hover:bg-emerald-400 text-black font-semibold px-4 py-2 rounded-lg transition-colors"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-zinc-400"
          >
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
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-400 hover:text-white">About</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-400 hover:text-white">Features</a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-400 hover:text-white">Pricing</a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-zinc-400 hover:text-white">FAQ</a>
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

      <main className="min-h-screen pt-16">
        {/* ── Background wrapper (hero → CTA) ── */}
        <div className="money-bg-wrapper">
        {/* ── Hero ── */}
        <section className="flex flex-col items-center justify-center px-4 pt-16 pb-14 sm:pt-20 sm:pb-16">
          <div className="max-w-3xl text-center">
            <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-emerald-400 text-sm font-medium">
                AI-powered business ideas
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-balance leading-[1.1] mb-6">
              Get a Simple Idea You Can Build This Week{" "}
              <span className="text-emerald-400">and Make Money With.</span>
            </h1>
            <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-10">
              No fluff, no hype. Just real, buildable business ideas with
              step-by-step plans, realistic revenue expectations, and honest risk
              assessments.
            </p>

            <div className="flex flex-col items-center justify-center gap-3 w-full max-w-sm mx-auto">
              <div className="flex w-full gap-3">
                <a
                  href="#pricing"
                  onClick={() => setTier("basic")}
                  className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-base transition-all hover:shadow-lg hover:shadow-emerald-500/20 text-center"
                >
                  Try Now
                </a>
                <a
                  href="#pricing"
                  onClick={() => setTier("max")}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-4 rounded-xl text-base font-black text-white max-gradient-animated hover:scale-105 hover:shadow-lg hover:shadow-pink-500/20 transition-all"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                  Try MAX
                </a>
              </div>
              <a
                href="#about"
                className="w-full py-4 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-semibold rounded-xl text-lg transition-all text-center"
              >
                Learn More
              </a>
            </div>
          </div>

          {/* Trust bar */}
          <div className="mt-16 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-zinc-500">
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
              No subscription
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
              Instant delivery
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
              Stripe-secured payments
            </span>
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
              100% yours to build
            </span>
          </div>
        </section>

        {/* ── Pricing ── */}
        <section id="pricing" className={`px-4 py-12 sm:py-16 transition-all duration-500 ${tier === "max" ? "gradient-bg-glow" : "bg-zinc-950/50"}`}>
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <span className="text-emerald-400 text-sm font-semibold uppercase tracking-wider">Pricing</span>
              <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
                Simple, one-time pricing.
              </h2>
              <p className="text-zinc-400 text-lg max-w-xl mx-auto">
                No subscriptions, no hidden fees. Pay once, get your ideas, and go build.
              </p>

              {/* Tier toggle */}
              <div className="flex items-center justify-center gap-3 mt-8">
                <button
                  onClick={() => setTier("basic")}
                  className={`px-6 py-3 rounded-xl text-sm font-semibold transition-all ${
                    tier === "basic"
                      ? "bg-zinc-800 text-white border border-zinc-700"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  Basic
                </button>
                <div className="relative">
                  <button
                    onClick={() => setTier("max")}
                    className={`relative px-8 py-3 rounded-xl text-sm font-black text-white transition-all max-gradient-animated ${tier === "max" ? "max-glow-pulse scale-105" : "hover:scale-105"}`}
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                      MAX
                    </span>
                  </button>
                  <div className="absolute -top-1 -right-1 w-3 h-3 max-sparkle" style={{ animationDelay: "0s" }}>
                    <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-amber-400"><path d="M12 2L13.5 9.5L21 12L13.5 14.5L12 22L10.5 14.5L3 12L10.5 9.5L12 2Z" fill="currentColor"/></svg>
                  </div>
                  <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 max-sparkle" style={{ animationDelay: "1s" }}>
                    <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-purple-400"><path d="M12 2L13.5 9.5L21 12L13.5 14.5L12 22L10.5 14.5L3 12L10.5 9.5L12 2Z" fill="currentColor"/></svg>
                  </div>
                  <div className="absolute top-0 -left-2 w-2 h-2 max-sparkle" style={{ animationDelay: "0.5s" }}>
                    <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-pink-400"><path d="M12 2L13.5 9.5L21 12L13.5 14.5L12 22L10.5 14.5L3 12L10.5 9.5L12 2Z" fill="currentColor"/></svg>
                  </div>
                </div>
              </div>

              {/* MAX description */}
              {tier === "max" && (
                <div className="mt-6 max-w-lg mx-auto">
                  <div className="relative rounded-2xl overflow-hidden">
                    <div className="absolute inset-0 max-gradient-animated opacity-20" />
                    <div className="relative px-6 py-4 bg-zinc-900/80 backdrop-blur-sm border border-pink-500/20 rounded-2xl">
                      <div className="flex items-center justify-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                        <span className="max-text-shine font-black text-lg tracking-wide">MAX TIER</span>
                        <svg className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                      </div>
                      <p className="text-sm text-zinc-300 text-center">
                        Powered by <strong className="text-white">GPT-5.2</strong> — deeper market research, sharper monetization angles, competitive analysis, full tech stack picks, and a ready-to-paste AI coding prompt.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl p-8 border transition-all duration-500 ${
                    tier === "max"
                      ? plan.popular
                        ? "max-border-rotate bg-zinc-900/90 border-transparent max-glow-pulse"
                        : "max-border-rotate bg-zinc-900/90 border-transparent"
                      : plan.popular
                        ? "bg-emerald-500/5 border-emerald-500/30 shadow-lg shadow-emerald-500/5"
                        : "bg-zinc-900 border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  {plan.popular && tier !== "max" && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-emerald-500 text-black text-xs font-bold rounded-full">
                      BEST VALUE
                    </div>
                  )}
                  {plan.popular && tier === "max" && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-white text-[10px] font-black max-gradient-animated z-10 whitespace-nowrap">
                      ✦ MAX &middot; BEST VALUE ✦
                    </div>
                  )}
                  <div className="text-center">
                    <h3 className="text-xl font-semibold mb-2">
                      {tier === "max" && <span className="max-text-shine font-black">MAX </span>}
                      {plan.name}
                    </h3>
                    {isFirstPurchase ? (
                      <div className="mb-1">
                        <span className="text-lg text-zinc-600 line-through mr-2">{plan.price[tier]}</span>
                        <span className={`text-4xl font-bold ${tier === "max" ? "max-text-shine" : "text-emerald-400"}`}>{plan.discountPrice[tier]}</span>
                      </div>
                    ) : (
                      <div className={`text-4xl font-bold mb-1 ${tier === "max" ? "max-text-shine" : ""}`}>{plan.price[tier]}</div>
                    )}
                    <p className="text-xs text-zinc-500 mb-4">
                      {isFirstPurchase ? (
                        <span className="text-emerald-400 font-semibold">First purchase discount!</span>
                      ) : (
                        "one-time payment"
                      )}
                    </p>
                    <p className="text-sm text-zinc-400 mb-6">{plan.description[tier]}</p>
                    <ul className="text-left text-sm text-zinc-400 space-y-2 mb-6">
                      {[
                        "Full 7-day build plan",
                        "Monetization strategy",
                        "Customer acquisition tactics",
                        "Honest risk assessment",
                        plan.popular ? "5 different categories" : "Deep single focus",
                        ...(tier === "max" ? [
                          "GPT-5.2 deep reasoning",
                          "Market validation & competitors",
                          "Tech stack recommendation",
                          "Scaling to 100 customers",
                          "Detailed AI coding prompt (300-500 words)",
                        ] : []),
                      ].map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <svg className={`w-4 h-4 shrink-0 ${tier === "max" ? "text-pink-400" : "text-emerald-500"}`} fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          {item}
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => handleCheckout(plan.id)}
                      className={`w-full py-3.5 px-6 rounded-xl font-bold transition-all ${
                        tier === "max"
                          ? "text-white max-gradient-animated hover:scale-[1.02] hover:shadow-lg hover:shadow-pink-500/20"
                          : plan.popular
                            ? "bg-emerald-500 hover:bg-emerald-400 text-black"
                            : "bg-zinc-800 hover:bg-zinc-700 text-white"
                      }`}
                    >
                      {tier === "max" ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                          Get Started with MAX
                        </span>
                      ) : "Get Started"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── About Section ── */}
        <section id="about" className="px-4 py-12 sm:py-16 bg-zinc-950/50">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <span className="text-emerald-400 text-sm font-semibold uppercase tracking-wider">About MoneyTree</span>
              <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
                We believe everyone deserves a shot at building something profitable.
              </h2>
              <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
                Most people don&apos;t lack talent — they lack direction. MoneyTree bridges that gap.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800">
                <h3 className="text-xl font-semibold mb-3">The Problem</h3>
                <p className="text-zinc-400 leading-relaxed">
                  You want to build something and make money, but you&apos;re stuck on &quot;what.&quot;
                  Browsing Reddit, Twitter, and YouTube for ideas leads to analysis paralysis.
                  Courses sell you on $10k/month dreams but never give you a concrete starting point.
                  You end up going in circles.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800">
                <h3 className="text-xl font-semibold mb-3">Our Solution</h3>
                <p className="text-zinc-400 leading-relaxed">
                  MoneyTree uses a carefully engineered AI system to generate business ideas that
                  are genuinely simple to build. Every idea comes with a 7-day build plan, a
                  monetization strategy, customer acquisition tactics, and honest revenue estimates.
                  No hype, no guru energy — just a plan you can start executing today.
                </p>
              </div>
            </div>

            <div className="mt-12 p-6 rounded-2xl bg-gradient-to-r from-emerald-500/5 to-transparent border border-emerald-500/10">
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <span className="text-2xl">🎯</span>
                </div>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Our Promise</h4>
                  <p className="text-zinc-400">
                    Every idea we generate is filtered for simplicity, viability, and speed.
                    If it takes more than a week to build or requires venture capital, it doesn&apos;t make the cut.
                    We&apos;d rather give you something modest that actually works than something grand that never ships.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── What You Get ── */}
        <section id="features" className="px-4 py-12 sm:py-16">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <span className="text-emerald-400 text-sm font-semibold uppercase tracking-wider">What You Get</span>
              <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
                Every idea is a complete blueprint.
              </h2>
              <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
                Not just a one-liner. Each idea is a structured, actionable plan
                you can start building the moment you read it.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: "💡",
                  title: "The Concept",
                  desc: "A clear, jargon-free explanation of what the business is and how it works.",
                },
                {
                  icon: "🎯",
                  title: "Target Audience",
                  desc: "Exactly who will pay for this and why they need it. No vague demographics.",
                },
                {
                  icon: "📅",
                  title: "7-Day Build Plan",
                  desc: "Day-by-day breakdown of what to build. Start Monday, launch by Sunday.",
                },
                {
                  icon: "👥",
                  title: "First 10 Customers",
                  desc: "Five specific, actionable tactics to land your first paying customers fast.",
                },
                {
                  icon: "💰",
                  title: "Monetization Plan",
                  desc: "Pricing model, revenue strategy, and when to expect your first dollar.",
                },
                {
                  icon: "📊",
                  title: "Revenue Estimates",
                  desc: "Conservative projections for months 1, 3, and 6. Honest numbers, not dreams.",
                },
                {
                  icon: "⚠️",
                  title: "Risks & Pitfalls",
                  desc: "What could go wrong and why it might fail. We don't hide the downsides.",
                },
                {
                  icon: "⚡",
                  title: "AI-Friendly",
                  desc: "Ideas designed to be accelerated with AI tools — build faster, launch sooner.",
                },
                {
                  icon: "🔓",
                  title: "No Strings Attached",
                  desc: "The idea is 100% yours. No revenue share, no attribution, no licensing fees.",
                },
              ].map((f) => (
                <div
                  key={f.title}
                  className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700 transition-colors"
                >
                  <span className="text-2xl mb-3 block">{f.icon}</span>
                  <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── How It Works ── */}
        <section className="px-4 py-12 sm:py-16 bg-zinc-950/50">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <span className="text-emerald-400 text-sm font-semibold uppercase tracking-wider">How It Works</span>
              <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
                Four steps. Under two minutes.
              </h2>
            </div>

            <div className="grid md:grid-cols-4 gap-8">
              {[
                {
                  step: "1",
                  title: "Pick Your Plan",
                  desc: "Choose between a single focused idea or a bundle of five. Pick Basic or MAX for deeper analysis.",
                },
                {
                  step: "2",
                  title: "Tell Us About You",
                  desc: "Answer a few quick questions — your experience, goals, and preferred audience — so the AI tailors ideas to you.",
                },
                {
                  step: "3",
                  title: "Pay Securely",
                  desc: "Quick checkout through Stripe. Card, Apple Pay, Google Pay — whatever works. Takes 30 seconds.",
                },
                {
                  step: "4",
                  title: "Get Your Blueprint",
                  desc: "Instantly receive your AI-generated business plan(s). Copy, save, and start building today.",
                },
              ].map((s) => (
                <div key={s.step} className="text-center">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xl mx-auto mb-4">
                    {s.step}
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Sample Output ── */}
        <section className="px-4 py-12 sm:py-16">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <span className="text-emerald-400 text-sm font-semibold uppercase tracking-wider">Sample</span>
              <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
                Here&apos;s what an idea looks like.
              </h2>
              <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
                This is the actual structure you&apos;ll receive — detailed, honest, and ready to execute.
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 sm:p-8 font-[family-name:var(--font-geist-mono)] text-sm leading-relaxed">
              <div className="space-y-4 text-zinc-300">
                <h3 className="text-emerald-400 text-lg font-bold font-[family-name:var(--font-geist-sans)]">Niche Newsletter Sponsorship Marketplace</h3>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">The Concept</p>
                  <p>A simple directory where small newsletter creators list their sponsorship slots and advertisers browse and book them. Think &quot;Fiverr for newsletter ads.&quot;</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">7-Day Build Plan</p>
                  <p className="text-zinc-500">Day 1: Design database schema and landing page...</p>
                  <p className="text-zinc-500">Day 2: Build newsletter listing form...</p>
                  <p className="text-zinc-500 italic">...full 7-day breakdown included</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Revenue Estimate</p>
                  <p>Month 1: €100–€300 · Month 3: €500–€1,200 · Month 6: €1,500–€3,000</p>
                </div>
                <div>
                  <p className="text-zinc-500 text-xs uppercase tracking-wider mb-1">Risks</p>
                  <p className="text-zinc-500">Chicken-and-egg marketplace problem, competition from Swapstack, low initial liquidity...</p>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-zinc-800 text-center">
                <p className="text-zinc-600 text-xs">This is a shortened preview. Actual output includes all 9 sections in full detail.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="px-4 py-12 sm:py-16">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <span className="text-emerald-400 text-sm font-semibold uppercase tracking-wider">FAQ</span>
              <h2 className="text-3xl sm:text-4xl font-bold mt-3 mb-4">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between p-5 text-left hover:bg-zinc-800/30 transition-colors"
                  >
                    <span className="font-medium pr-4">{faq.q}</span>
                    <svg
                      className={`w-5 h-5 text-zinc-500 shrink-0 transition-transform ${openFaq === i ? "rotate-180" : ""}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {openFaq === i && (
                    <div className="px-5 pb-5 text-sm text-zinc-400 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA Banner ── */}
        <section className="px-4 py-12 sm:py-16 relative overflow-hidden">
          <div className="absolute inset-0 gradient-bg-glow opacity-50" />
          <div className="max-w-3xl mx-auto text-center relative z-10">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Ready to start building?
            </h2>
            <p className="text-zinc-400 text-lg mb-8 max-w-xl mx-auto">
              Stop overthinking. Pick a plan, get an idea, and start building this week.
              Your future side income is one click away.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="#pricing"
                className="w-full sm:w-auto inline-block px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-lg transition-all hover:shadow-lg hover:shadow-emerald-500/20"
              >
                Get Started — Basic
              </a>
              <a
                href="#pricing"
                onClick={() => setTier("max")}
                className="group w-full sm:w-auto relative inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-lg font-black text-white max-gradient-animated hover:scale-105 hover:shadow-lg hover:shadow-pink-500/20 transition-all"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                Try MAX
              </a>
            </div>
            <p className="mt-6 text-sm text-zinc-600">
              No subscription &middot; One-time payment &middot; Instant delivery
            </p>
          </div>
        </section>

        </div>{/* end money-bg-wrapper */}

        {/* ── Footer ── */}
        <footer className="border-t border-zinc-800 px-4 py-12">
          <div className="max-w-6xl mx-auto">
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8 mb-12">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-emerald-400 text-xl">🌳</span>
                  <span className="font-bold text-lg">MoneyTree</span>
                </div>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  Simple, actionable business ideas you can build in a week and make money with.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-4">Product</h4>
                <ul className="space-y-2 text-sm text-zinc-500">
                  <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                  <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
                  <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-4">Company</h4>
                <ul className="space-y-2 text-sm text-zinc-500">
                  <li><a href="#about" className="hover:text-white transition-colors">About</a></li>
                  {!user && (
                    <>
                      <li><Link href="/signin" className="hover:text-white transition-colors">Sign In</Link></li>
                      <li><Link href="/signup" className="hover:text-white transition-colors">Sign Up</Link></li>
                    </>
                  )}
                  {user && (
                    <li><Link href="/your-ideas" className="hover:text-white transition-colors">Your Ideas</Link></li>
                  )}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-4">Legal</h4>
                <ul className="space-y-2 text-sm text-zinc-500">
                  <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                  <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
                </ul>
              </div>
            </div>
            <div className="pt-8 border-t border-zinc-800 text-center text-sm text-zinc-600">
              MoneyTree &copy; {new Date().getFullYear()}. All rights reserved.
              <span className="block mt-1 text-xs text-zinc-700">Operated by AGROMAR PROD SRL</span>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
