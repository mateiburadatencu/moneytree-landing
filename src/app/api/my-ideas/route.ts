import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Get the authenticated user from the request cookies
    const cookieStore = cookies();
    const supabaseAuth = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll() {},
        },
      }
    );

    const { data: { user } } = await supabaseAuth.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Use service client to read ideas (bypasses RLS)
    const supabase = createServiceClient();
    const { data: ideas, error } = await supabase
      .from("ideas")
      .select("id, title, content, tier, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching ideas:", error);
      return NextResponse.json({ error: "Failed to fetch ideas" }, { status: 500 });
    }

    return NextResponse.json({ ideas: ideas || [] });
  } catch (err) {
    console.error("My ideas error:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
