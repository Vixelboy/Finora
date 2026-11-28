import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code"); let next = searchParams.get("next") ?? "/dashboard";
  if (!next.startsWith("/") || next.startsWith("//")) next = "/dashboard"; // cegah open redirect
  if (code) { const { error } = await createClient().auth.exchangeCodeForSession(code); if (!error) return NextResponse.redirect(`${origin}${next}`); }
  return NextResponse.redirect(`${origin}/login`);
}
