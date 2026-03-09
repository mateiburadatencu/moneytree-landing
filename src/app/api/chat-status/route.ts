import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId) {
      return NextResponse.json({ error: "Missing session ID" }, { status: 400 });
    }

    const supabase = createServiceClient();
    const { data: session } = await supabase
      .from("sessions")
      .select("chat_unlocked, tier")
      .eq("id", sessionId)
      .single();

    if (!session) {
      return NextResponse.json({ unlocked: false });
    }

    // If not yet unlocked in DB, check recent Stripe sessions as fallback
    if (!session.chat_unlocked) {
      try {
        const sessions = await getStripe().checkout.sessions.list({ limit: 10 });
        for (const s of sessions.data) {
          if (
            s.metadata?.type === "chat_addon" &&
            s.metadata?.parentSessionId === sessionId &&
            s.payment_status === "paid"
          ) {
            await supabase
              .from("sessions")
              .update({ chat_unlocked: true })
              .eq("id", sessionId);
            session.chat_unlocked = true;
            break;
          }
        }
      } catch {
        // Fallback: just return current state
      }
    }

    return NextResponse.json({
      unlocked: session.chat_unlocked,
      isMax: session.tier === "max",
    });
  } catch {
    return NextResponse.json({ unlocked: false }, { status: 500 });
  }
}
