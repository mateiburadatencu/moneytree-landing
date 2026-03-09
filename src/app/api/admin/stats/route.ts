import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createServiceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const PRICE_MAP: Record<string, number> = {
  "basic-1": 2.99,
  "basic-5": 9.99,
  "max-1": 4.99,
  "max-5": 14.99,
  "chat": 2.99,
};

async function getUser(req: NextRequest) {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll() {},
      },
    }
  );
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function GET(req: NextRequest) {
  const user = await getUser(req);

  if (!user || user.email !== process.env.ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const supabase = createServiceClient();

  const [sessionsRes, reviewsRes] = await Promise.all([
    supabase
      .from("sessions")
      .select("id, user_id, idea_count, tier, chat_unlocked, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("reviews")
      .select("id, session_id, user_id, rating, review_text, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const sessions = sessionsRes.data || [];
  const reviews = reviewsRes.data || [];

  let totalRevenue = 0;
  let chatRevenue = 0;
  const totalPurchases = sessions.length;
  let chatUnlocks = 0;

  const tierCounts: Record<string, number> = { basic: 0, max: 0 };
  const planCounts: Record<string, number> = { "1-idea": 0, "5-ideas": 0 };
  const dailyCounts: Record<string, number> = {};

  for (const s of sessions) {
    const key = `${s.tier}-${s.idea_count}`;
    totalRevenue += PRICE_MAP[key] || 0;

    if (s.chat_unlocked) {
      chatRevenue += PRICE_MAP["chat"] || 0;
      chatUnlocks++;
    }

    tierCounts[s.tier] = (tierCounts[s.tier] || 0) + 1;
    const planKey = s.idea_count === 1 ? "1-idea" : "5-ideas";
    planCounts[planKey] = (planCounts[planKey] || 0) + 1;

    const day = new Date(s.created_at).toISOString().split("T")[0];
    dailyCounts[day] = (dailyCounts[day] || 0) + 1;
  }

  const last30Days: { date: string; count: number }[] = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    last30Days.push({ date: key, count: dailyCounts[key] || 0 });
  }

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  return NextResponse.json({
    revenue: {
      total: Math.round(totalRevenue * 100) / 100,
      chatRevenue: Math.round(chatRevenue * 100) / 100,
      totalPurchases,
      chatUnlocks,
      avgOrderValue:
        totalPurchases > 0
          ? Math.round((totalRevenue / totalPurchases) * 100) / 100
          : 0,
    },
    analytics: {
      tierCounts,
      planCounts,
      last30Days,
    },
    reviews: {
      items: reviews,
      avgRating: Math.round(avgRating * 100) / 100,
      total: reviews.length,
    },
  });
}
