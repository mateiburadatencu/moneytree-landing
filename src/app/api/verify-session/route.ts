import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId) {
      return NextResponse.json({ error: "Missing session ID" }, { status: 400 });
    }

    const supabase = createServiceClient();
    const { data: session } = await supabase
      .from("sessions")
      .select("idea_count, used")
      .eq("id", sessionId)
      .single();

    if (session && !session.used) {
      return NextResponse.json({ valid: true, ideaCount: session.idea_count });
    }

    if (session?.used) {
      return NextResponse.json({ error: "Session already used" }, { status: 403 });
    }

    // Fallback: verify directly with Stripe
    const stripeSession = await getStripe().checkout.sessions.retrieve(sessionId);

    if (stripeSession.payment_status === "paid") {
      const ideaCount = parseInt(stripeSession.metadata?.ideaCount || "1", 10);
      return NextResponse.json({ valid: true, ideaCount });
    }

    return NextResponse.json({ error: "Payment not completed" }, { status: 402 });
  } catch (err) {
    console.error("Session verification error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
