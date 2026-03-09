import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const { sessionId, rating, reviewText } = await req.json();

    if (!sessionId || !rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Invalid rating" }, { status: 400 });
    }

    const supabase = createServiceClient();

    const { data: session } = await supabase
      .from("sessions")
      .select("id, user_id")
      .eq("id", sessionId)
      .single();

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const { data: existing } = await supabase
      .from("reviews")
      .select("id")
      .eq("session_id", sessionId)
      .single();

    if (existing) {
      await supabase
        .from("reviews")
        .update({ rating, review_text: reviewText || null })
        .eq("session_id", sessionId);
    } else {
      await supabase.from("reviews").insert({
        session_id: sessionId,
        user_id: session.user_id,
        rating,
        review_text: reviewText || null,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Review error:", err);
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId");
    if (!sessionId) {
      return NextResponse.json({ error: "Missing sessionId" }, { status: 400 });
    }

    const supabase = createServiceClient();
    const { data } = await supabase
      .from("reviews")
      .select("rating, review_text")
      .eq("session_id", sessionId)
      .single();

    return NextResponse.json({ review: data || null });
  } catch {
    return NextResponse.json({ review: null });
  }
}
