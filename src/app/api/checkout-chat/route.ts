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
      .select("tier, chat_unlocked")
      .eq("id", sessionId)
      .single();

    if (!session || session.tier !== "max") {
      return NextResponse.json({ error: "Chat is only available for MAX plans" }, { status: 403 });
    }

    if (session.chat_unlocked) {
      return NextResponse.json({ error: "Chat already unlocked" }, { status: 400 });
    }

    const priceId = process.env.STRIPE_PRICE_CHAT_ADDON;
    if (!priceId) {
      return NextResponse.json({ error: "Chat price not configured" }, { status: 500 });
    }

    const checkoutSession = await getStripe().checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/generate?session_id=${sessionId}&chat=1`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/generate?session_id=${sessionId}`,
      metadata: {
        type: "chat_addon",
        parentSessionId: sessionId,
      },
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (err) {
    console.error("Chat checkout error:", err);
    return NextResponse.json(
      { error: "Failed to create chat checkout" },
      { status: 500 }
    );
  }
}
