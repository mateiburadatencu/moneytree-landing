import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const supabase = createServiceClient();

    if (session.metadata?.type === "chat_addon") {
      const parentId = session.metadata.parentSessionId;
      if (parentId) {
        await supabase
          .from("sessions")
          .update({ chat_unlocked: true })
          .eq("id", parentId);
        console.log(`Chat unlocked for session ${parentId}`);
      }
    } else {
      const ideaCount = parseInt(session.metadata?.ideaCount || "1", 10);
      const tier = session.metadata?.tier || "basic";
      const userId = session.metadata?.user_id || null;
      const preferences = session.metadata?.preferences || null;

      await supabase.from("sessions").insert({
        id: session.id,
        user_id: userId,
        idea_count: ideaCount,
        used: false,
        tier,
        chat_unlocked: false,
        idea_content: "",
        preferences: preferences ? JSON.parse(preferences) : null,
      });
      console.log(`Payment confirmed: session ${session.id}, ${ideaCount} ideas, tier: ${tier}, user: ${userId || "anonymous"}`);
    }
  }

  return NextResponse.json({ received: true });
}
