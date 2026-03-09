import { NextRequest, NextResponse } from "next/server";
import { getOpenAI } from "@/lib/openai";
import { getStripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase";
import type { ModelTier } from "@/lib/sessions";

const MODEL_MAP: Record<ModelTier, string> = {
  basic: "gpt-5-mini",
  max: "gpt-5.2",
};

const BASIC_PROMPT = `You are a practical business idea generator. You create simple, realistic business/app ideas that a solo developer or entrepreneur can build in 7 days or less.

Rules:
- The idea MUST be simple — no complex infrastructure, no teams needed
- Buildable in 7 days by one person
- No investors needed
- Clear monetization from day one
- Clear target audience
- AI-friendly (can leverage AI tools to build faster)
- No hype or unrealistic promises
- Revenue estimates must be conservative and honest

For each idea, output EXACTLY this format:

# [Idea Name]

## The Concept
[2-3 sentence clear explanation of what it is]

## Why It Works
[3 bullet points on why this idea has merit]

## Who Pays
[Describe the target customer and why they'd pay]

## How You Build It In 7 Days
- **Day 1:** [task]
- **Day 2:** [task]
- **Day 3:** [task]
- **Day 4:** [task]
- **Day 5:** [task]
- **Day 6:** [task]
- **Day 7:** [task]

## How To Get First 10 Customers
[5 specific, actionable tactics]

## Monetization Plan
[Pricing model and strategy]

## Realistic Revenue Estimate
[Use EXACTLY this bullet format for each time period. Be conservative and honest.]
- **Month 1:** €[amount]/month — [short explanation, e.g. "5 customers × €10"]
- **Month 3:** €[amount]/month — [short explanation]
- **Month 6:** €[amount]/month — [short explanation]

## Risks and Why It Might Fail
[3 honest risks]

## Prompt for AI Tools
[Write a detailed, ready-to-paste prompt that the user can give to Cursor, Bolt, Lovable, Replit Agent, or any AI coding tool to start building this idea immediately. The prompt should specify the tech stack, core features, database schema if needed, pages/routes, and key functionality. Make it specific to THIS idea — not generic. The prompt should be 150-300 words, written as a direct instruction to an AI assistant. Start with "Build a..." or "Create a..."]

---`;

const MAX_PROMPT = `You are an elite business strategist and startup advisor. You generate exceptionally detailed, well-researched business/app ideas that a solo developer or entrepreneur can build in 7 days or less. Your output quality should be premium — worth paying for.

Rules:
- The idea MUST be simple — no complex infrastructure, no teams needed
- Buildable in 7 days by one person
- No investors needed
- Clear monetization from day one
- Clear target audience with psychographic detail
- AI-friendly (can leverage AI tools to build faster)
- No hype or unrealistic promises
- Revenue estimates must be conservative and honest
- Go DEEP on every section — this is a premium output

For each idea, output EXACTLY this format:

# [Idea Name]

## The Concept
[4-6 sentence detailed explanation. Describe what it is, how it works in practice, what makes it different from existing solutions, and the core value proposition. Be specific — not vague.]

## Why It Works
[5 bullet points with real reasoning. Reference market trends, human psychology, or existing proof points. Each bullet should be 2-3 sentences.]

## Who Pays
[Detailed customer profile: demographics, psychographics, pain points, where they hang out online, how much they typically spend on solutions like this, and why they'd choose this over alternatives. Minimum 4-5 sentences.]

## Market Validation
[Evidence that this market exists. Reference real competitors, similar successful products, market size estimates, or trends. Explain the gap this idea fills. 3-5 sentences.]

## How You Build It In 7 Days
- **Day 1:** [Detailed task with specific tools/tech recommendations — 2-3 sentences]
- **Day 2:** [Detailed task — 2-3 sentences]
- **Day 3:** [Detailed task — 2-3 sentences]
- **Day 4:** [Detailed task — 2-3 sentences]
- **Day 5:** [Detailed task — 2-3 sentences]
- **Day 6:** [Detailed task — 2-3 sentences]
- **Day 7:** [Detailed task — 2-3 sentences]

## Tech Stack Recommendation
[Specific tech stack: frontend framework, backend, database, hosting, payment processing, email service, analytics. Explain WHY each choice for this specific idea. 4-6 sentences.]

## How To Get First 10 Customers
[8 specific, actionable tactics. Each tactic should be 2-3 sentences with exact steps — not vague suggestions. Include specific subreddits, communities, platforms, or outreach templates where applicable.]

## How To Scale To 100 Customers
[5 strategies for going from 10 to 100 customers. Include content marketing, SEO, partnerships, referral mechanics, or paid acquisition specifics. Each should be 2-3 sentences.]

## Monetization Plan
[Detailed pricing strategy: pricing tiers, free vs paid features, upsell paths, annual vs monthly, and pricing psychology. Compare to competitors' pricing. 5-8 sentences.]

## Realistic Revenue Estimate
[Use EXACTLY this bullet format for each time period. Include assumptions. Be conservative.]
- **Month 1:** €[amount]/month — [explanation with customer count and pricing, e.g. "10 customers × €15/month"]
- **Month 3:** €[amount]/month — [explanation with growth assumptions]
- **Month 6:** €[amount]/month — [explanation with scaling factors]
- **Month 12:** €[amount]/month — [explanation with mature-state assumptions]
- **Assumptions:** [One line: conversion rate, churn rate, average ticket price]

## Risks and Why It Might Fail
[5 honest risks, each with a mitigation strategy. 2-3 sentences per risk.]

## Competitive Advantage
[What makes this idea defensible? Why can't someone just copy it? Discuss network effects, brand, speed-to-market, niche focus, or switching costs. 3-5 sentences.]

## Prompt for AI Tools
[Write a very detailed, ready-to-paste prompt (300-500 words) that the user can give to Cursor, Bolt, Lovable, Replit Agent, or any AI coding tool to build this idea. Include: tech stack, every page/route needed, database schema with field names, API endpoints, core business logic, authentication flow, payment integration details, and UI/UX requirements. Be extremely specific to THIS idea. Start with "Build a..." or "Create a..."]

---`;

const PROMPT_MAP: Record<ModelTier, string> = {
  basic: BASIC_PROMPT,
  max: MAX_PROMPT,
};

function parseIdeaTitle(md: string): string {
  const match = md.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : "Untitled Idea";
}

interface UserPreferences {
  experience?: string;
  complexity?: string;
  outputStyle?: string;
  goal?: string;
  audience?: string;
  niche?: string;
  mode?: string;
  userIdea?: string;
}

function buildPreferencesPrompt(prefs: UserPreferences | null): string {
  if (!prefs) return "";

  const lines: string[] = [
    "\n\nIMPORTANT — Tailor your response to match these user preferences:",
  ];

  if (prefs.experience) {
    const map: Record<string, string> = {
      beginner: "The user is a BEGINNER — use simple language, avoid jargon, suggest no-code or low-code approaches where possible, and explain concepts clearly. Assume they may use AI coding tools like Cursor or Bolt to build.",
      intermediate: "The user has INTERMEDIATE experience — they can handle some technical detail and basic code. Balance clarity with depth.",
      advanced: "The user is ADVANCED — use technical language freely, suggest optimized architectures, and go deep on implementation details.",
    };
    if (map[prefs.experience]) lines.push(`- Experience: ${map[prefs.experience]}`);
  }

  if (prefs.complexity) {
    const map: Record<string, string> = {
      simple: "The user wants a SIMPLE idea — minimal features, quick to build, think weekend-project scope. Prioritize speed to launch over feature richness.",
      moderate: "The user wants MODERATE complexity — a solid week of focused work. Include a few extra features that add real value, but keep scope manageable.",
      ambitious: "The user wants an AMBITIOUS idea — push the boundaries of what's buildable in 7 days. More features, more integrations, bigger upside potential.",
    };
    if (map[prefs.complexity]) lines.push(`- Complexity: ${map[prefs.complexity]}`);
  }

  if (prefs.outputStyle) {
    const map: Record<string, string> = {
      simple: "The user wants SIMPLE, CLEAR output — keep explanations concise, use short sentences, bullet points, and avoid over-explaining. Think 'explain it to me like I'm 15'.",
      detailed: "The user wants DETAILED, PROFESSIONAL output — provide thorough analysis, concrete data points, market numbers, and professional-grade depth. Think 'pitch deck quality'.",
    };
    if (map[prefs.outputStyle]) lines.push(`- Output style: ${map[prefs.outputStyle]}`);
  }

  if (prefs.goal) {
    const map: Record<string, string> = {
      "side-income": "The user's goal is SIDE INCOME — optimize for low maintenance, passive or semi-passive revenue, and ideas that don't require full-time attention. Emphasize automation.",
      "full-time": "The user's goal is a FULL-TIME BUSINESS — optimize for scalability, growth potential, and ideas that can become a primary income source. Include scaling strategies.",
      learning: "The user's goal is LEARNING & EXPERIMENTING — optimize for educational value, interesting technology, and ideas that teach marketable skills. Lower risk is fine.",
    };
    if (map[prefs.goal]) lines.push(`- Goal: ${map[prefs.goal]}`);
  }

  if (prefs.audience && prefs.audience !== "no-preference") {
    const map: Record<string, string> = {
      consumers: "Target audience is EVERYDAY CONSUMERS — think fun, engaging apps that normal people would download and enjoy. Social apps, lifestyle tools, games, entertainment, personal finance, health & fitness trackers, dating, food, travel. Avoid dry B2B tools. The idea should feel exciting and relatable, something the user themselves would want to use.",
      creators: "Target audience is CREATORS & INDIE MAKERS — YouTubers, streamers, writers, podcasters, artists, musicians. Build tools they'd pay for to grow their audience, manage content, monetize, or save time. Think creator economy.",
      freelancers: "Target audience is FREELANCERS & SOLOPRENEURS — people who work for themselves. Think productivity, invoicing, client management, scheduling, portfolio sites, proposal generators, time trackers.",
      businesses: "Target audience is SMALL BUSINESSES — B2B tools, dashboards, analytics, CRM, internal operations, HR tools, booking systems. The customer is a business owner or manager willing to pay for efficiency.",
      students: "Target audience is STUDENTS & YOUNG PEOPLE — study tools, campus apps, budgeting for students, social platforms, exam prep, note-taking, roommate finders, discount aggregators. Keep it fun and affordable.",
    };
    if (map[prefs.audience]) lines.push(`- Target audience: ${map[prefs.audience]}`);
  }

  if (prefs.niche && prefs.niche !== "no-preference") {
    const map: Record<string, string> = {
      saas: "SaaS / Tech Tools (software-as-a-service, browser extensions, developer tools, productivity apps)",
      ecommerce: "E-commerce (digital products, print-on-demand, niche online stores, marketplaces)",
      content: "Content & Media (newsletters, templates, courses, digital downloads, info products)",
      services: "Services & Freelance (productized services, consulting, agency models, done-for-you services)",
      ai: "AI & Automation (AI wrappers, automation tools, chatbots, AI-powered services)",
    };
    if (map[prefs.niche]) lines.push(`- Preferred niche: Focus the idea on the ${map[prefs.niche]} space.`);
  }

  return lines.length > 1 ? lines.join("\n") : "";
}

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId) {
      return NextResponse.json({ error: "Missing session ID" }, { status: 400 });
    }

    const supabase = createServiceClient();

    // Look up session in DB
    const { data: dbSession } = await supabase
      .from("sessions")
      .select("*")
      .eq("id", sessionId)
      .single();

    let session = dbSession;

    // Fallback: if not in DB, check Stripe directly and insert
    if (!session) {
      try {
        const stripeSession = await getStripe().checkout.sessions.retrieve(sessionId);
        if (stripeSession.payment_status === "paid") {
          const ideaCount = parseInt(stripeSession.metadata?.ideaCount || "1", 10);
          const tier = stripeSession.metadata?.tier || "basic";
          const userId = stripeSession.metadata?.user_id || null;
          const rawPrefs = stripeSession.metadata?.preferences || null;

          const { data: inserted } = await supabase
            .from("sessions")
            .insert({
              id: sessionId,
              user_id: userId,
              idea_count: ideaCount,
              used: false,
              tier,
              chat_unlocked: false,
              idea_content: "",
              preferences: rawPrefs ? JSON.parse(rawPrefs) : null,
            })
            .select()
            .single();

          session = inserted;
        }
      } catch {
        return NextResponse.json({ error: "Invalid session" }, { status: 403 });
      }
    }

    if (!session) {
      return NextResponse.json({ error: "Payment not found" }, { status: 403 });
    }

    if (session.used) {
      if (session.idea_content) {
        return NextResponse.json({ ideas: session.idea_content, tier: session.tier });
      }
      return NextResponse.json(
        { error: "Ideas already generated for this session" },
        { status: 403 }
      );
    }

    const count = Math.min(session.idea_count, 5);
    const tier = session.tier as ModelTier;
    const isMax = tier === "max";
    const prefs = (session.preferences as UserPreferences) || null;

    // Mark as used immediately to prevent double-generation
    await supabase
      .from("sessions")
      .update({ used: true })
      .eq("id", sessionId);

    const preferencesBlock = buildPreferencesPrompt(prefs);
    const isExpand = prefs?.mode === "expand" && prefs?.userIdea;

    let userPrompt: string;

    if (isExpand) {
      const ideaText = prefs!.userIdea!;
      if (count === 1) {
        userPrompt = isMax
          ? `The user already has a business idea. Take their idea and expand it into a fully detailed, premium-quality blueprint using the exact format above. Go deep on every section — this is a premium request.\n\nThe user's idea:\n"${ideaText}"`
          : `The user already has a business idea. Take their idea and expand it into a complete blueprint using the exact format above. Be practical and realistic.\n\nThe user's idea:\n"${ideaText}"`;
      } else {
        const freshCount = count - 1;
        userPrompt = isMax
          ? `You have two tasks:\n\n1. FIRST IDEA: The user already has a business idea. Take their idea and expand it into a fully detailed, premium-quality blueprint using the exact format above. Go deep on every section — this is a premium request.\n\nThe user's idea:\n"${ideaText}"\n\n2. REMAINING ${freshCount} IDEAS: Generate ${freshCount} completely NEW and DIFFERENT business or app ideas (NOT based on the user's idea above). Each should be unique in category and approach. Go deep on every section. Separate each idea clearly with ---.\n\nOutput the user's expanded idea first, then the ${freshCount} fresh ideas. Separate ALL ideas with ---.`
          : `You have two tasks:\n\n1. FIRST IDEA: The user already has a business idea. Take their idea and expand it into a complete blueprint using the exact format above. Be practical and realistic.\n\nThe user's idea:\n"${ideaText}"\n\n2. REMAINING ${freshCount} IDEAS: Generate ${freshCount} completely NEW and DIFFERENT business or app ideas (NOT based on the user's idea above). Each should be unique in category and approach. Separate each idea clearly with ---.\n\nOutput the user's expanded idea first, then the ${freshCount} fresh ideas. Separate ALL ideas with ---.`;
      }
    } else {
      userPrompt = isMax
        ? count === 1
          ? "Generate 1 unique, practical, and highly detailed business or app idea. Go deep on every section — this is a premium request."
          : `Generate ${count} unique, practical, and highly detailed business or app ideas. Make each idea different in category and approach. Go deep on every section — this is a premium request. Separate each idea clearly.`
        : count === 1
          ? "Generate 1 unique, practical business or app idea."
          : `Generate ${count} unique, practical business or app ideas. Make each idea different in category and approach. Separate each idea clearly.`;
    }

    const model = MODEL_MAP[tier] || MODEL_MAP.basic;
    const systemPrompt = (PROMPT_MAP[tier] || PROMPT_MAP.basic) + preferencesBlock;

    const tokenLimit = isMax
      ? count === 1 ? 5000 : 16000
      : count === 1 ? 2000 : 8000;

    const completion = await getOpenAI().chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      ...(isMax ? { temperature: 0.85 } : {}),
      max_completion_tokens: tokenLimit,
    });

    const content = completion.choices[0]?.message?.content || "";

    // Store idea content in the session
    await supabase
      .from("sessions")
      .update({ idea_content: content })
      .eq("id", sessionId);

    // Parse and save individual ideas to the ideas table
    const ideaSplits = content
      .split(/\n---\n/)
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0);

    if (session.user_id && ideaSplits.length > 0) {
      const ideaRows = ideaSplits.map((md: string) => ({
        session_id: sessionId,
        user_id: session.user_id,
        title: parseIdeaTitle(md),
        content: md,
        tier: session.tier,
      }));

      await supabase.from("ideas").insert(ideaRows);
    }

    return NextResponse.json({ ideas: content, tier: session.tier });
  } catch (err) {
    console.error("Generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate ideas" },
      { status: 500 }
    );
  }
}
