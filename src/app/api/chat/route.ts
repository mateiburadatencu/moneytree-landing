import { NextRequest, NextResponse } from "next/server";
import { getOpenAI } from "@/lib/openai";
import { createServiceClient } from "@/lib/supabase";

const MAX_MESSAGES = 50;

export async function POST(req: NextRequest) {
  try {
    const { sessionId, message, history } = await req.json();

    if (!sessionId || !message) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const supabase = createServiceClient();
    const { data: session } = await supabase
      .from("sessions")
      .select("chat_unlocked, idea_content")
      .eq("id", sessionId)
      .single();

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 403 });
    }

    if (!session.chat_unlocked) {
      return NextResponse.json({ error: "Chat not unlocked" }, { status: 403 });
    }

    if (Array.isArray(history) && history.length >= MAX_MESSAGES) {
      return NextResponse.json(
        { error: "Message limit reached (50 messages per session)" },
        { status: 429 }
      );
    }

    const systemPrompt = `You are an expert AI business advisor. The user has purchased a business idea from MoneyTree and wants to discuss it further with you.

Here is the full business idea that was generated for them:

---
${session.idea_content}
---

Your role:
- Answer questions about this specific idea
- Help refine, expand, or pivot the concept
- Give tactical advice on implementation, marketing, pricing, or technical decisions
- Be direct, practical, and honest — no fluff
- If the user asks about something unrelated to business or this idea, gently redirect them
- Keep responses concise but thorough (2-4 paragraphs max unless they ask for detail)`;

    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
    ];

    if (Array.isArray(history)) {
      for (const msg of history.slice(-20)) {
        if (msg.role === "user" || msg.role === "assistant") {
          messages.push({ role: msg.role, content: msg.content });
        }
      }
    }

    messages.push({ role: "user", content: message });

    const completion = await getOpenAI().chat.completions.create({
      model: "gpt-5.2",
      messages,
      temperature: 0.7,
      max_completion_tokens: 1000,
    });

    const reply = completion.choices[0]?.message?.content || "";

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("Chat error:", err);
    return NextResponse.json(
      { error: "Failed to get response" },
      { status: 500 }
    );
  }
}
