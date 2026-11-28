import { NextResponse } from "next/server";
import { createClient as admin } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
// Hanya berjalan di server. Service role key tidak pernah dikirim ke browser.
export async function POST() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY belum diatur di server" }, { status: 500 });
  const a = admin(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
  const { data: files } = await a.storage.from("avatars").list(user.id);
  if (files?.length) await a.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`));
  const { error } = await a.auth.admin.deleteUser(user.id); // CASCADE menghapus seluruh data terkait
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await sb.auth.signOut(); return NextResponse.json({ ok: true });
}
