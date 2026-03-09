import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase";

const PLAN_MAP: Record<string, { basic: string; max: string; ideaCount: number }> = {
  "1-idea": {
    basic: "STRIPE_PRICE_1_IDEA",
    max: "STRIPE_PRICE_1_IDEA_MAX",
    ideaCount: 1,
  },
  "5-ideas": {
    basic: "STRIPE_PRICE_5_IDEAS",
    max: "STRIPE_PRICE_5_IDEAS_MAX",
    ideaCount: 5,
  },
};

const COUPON_MAP: Record<string, Record<string, string>> = {
  "1-idea": {
    basic: "STRIPE_COUPON_1_IDEA_BASIC",
    max: "STRIPE_COUPON_1_IDEA_MAX",
  },
  "5-ideas": {
    basic: "STRIPE_COUPON_5_IDEAS_BASIC",
    max: "STRIPE_COUPON_5_IDEAS_MAX",
  },
};

async function verifyFirstPurchase(userId: string | undefined): Promise<boolean> {
  if (!userId) return false;
  try {
    const supabase = createServiceClient();
    const { count } = await supabase
      .from("sessions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    return (count ?? 0) === 0;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { planId, tier, userId, preferences, isFirstPurchase } = await req.json();
    const plan = PLAN_MAP[planId];
    const selectedTier = tier === "max" ? "max" : "basic";

    if (!plan) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    const priceId = process.env[plan[selectedTier]];
    if (!priceId) {
      return NextResponse.json(
        { error: "Price not configured" },
        { status: 500 }
      );
    }

    let discounts: { coupon: string }[] | undefined;
    if (isFirstPurchase && userId) {
      const confirmed = await verifyFirstPurchase(userId);
      if (confirmed) {
        const couponEnvKey = COUPON_MAP[planId]?.[selectedTier];
        const couponId = couponEnvKey ? process.env[couponEnvKey] : undefined;
        if (couponId && couponId !== "REPLACE_ME") {
          discounts = [{ coupon: couponId }];
        }
      }
    }

    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      ...(discounts ? { discounts } : {}),
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/generate?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/`,
      metadata: {
        ideaCount: plan.ideaCount.toString(),
        tier: selectedTier,
        ...(userId ? { user_id: userId } : {}),
        ...(preferences ? { preferences: JSON.stringify(preferences) } : {}),
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
