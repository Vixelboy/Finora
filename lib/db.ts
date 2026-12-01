import { z } from "zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { monthRange } from "@/lib/format";

export const sb = () => createClient();

export const ok = (r: any): any => {
  if (r?.error) throw new Error(r.error.message);
  return r?.data ?? [];
};

export const refresh = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("finora:refresh"));
  }
};

export async function uid(): Promise<string> {
  const { data } = await sb().auth.getSession();
  const id = data.session?.user?.id;
  if (!id) throw new Error("Sesi berakhir, silakan login ulang");
  return id;
}

export async function fetchAll(make: (a: number, b: number) => PromiseLike<any>): Promise<any[]> {
  const out: any[] = [];
  for (let i = 0; ; i += 1000) {
    const r = await make(i, i + 999);
    if (r.error) throw new Error(r.error.message);
    out.push(...(r.data ?? []));
    if ((r.data?.length ?? 0) < 1000) break;
  }
  return out;
}

export async function save(
  table: string,
  schema: z.ZodTypeAny,
  form: HTMLFormElement,
  id?: string,
  extra: Record<string, any> = {},
  onConflict?: string
) {
  const raw: Record<string, any> = {};
  new FormData(form).forEach((v, k) => (raw[k] = v === "" ? null : v));
  const p = schema.safeParse({ ...raw, ...extra });
  if (!p.success) {
    toast.error(p.error.issues[0].message);
    return false;
  }
  try {
    const s = sb();
    let r;
    if (id) r = await s.from(table).update(p.data).eq("id", id);
    else if (onConflict) r = await s.from(table).upsert({ ...p.data, user_id: await uid() }, { onConflict });
    else r = await s.from(table).insert({ ...p.data, user_id: await uid() });
    if (r.error) {
      toast.error(r.error.message);
      return false;
    }
    toast.success("Tersimpan ✨");
    refresh();
    return true;
  } catch (err: any) {
    toast.error(err?.message || "Gagal menyimpan data");
    return false;
  }
}

export async function spendByCategory(y: number, m: number) {
  const { from, to } = monthRange(y, m);
  const rows = await fetchAll((a, b) =>
    sb().from("expenses").select("category_id,amount").gte("expense_date", from).lt("expense_date", to).range(a, b)
  );
  const map: Record<string, number> = {};
  rows.forEach((r) => {
    if (r.category_id) map[r.category_id] = (map[r.category_id] || 0) + Number(r.amount);
  });
  return map;
}

let recurLock: Promise<void> | null = null;
export function ensureRecurring() {
  if (recurLock) return recurLock;
  recurLock = (async () => {
    const s = sb();
    const rows = ok(await s.from("bills").select("*").eq("recurring", true).order("due_date", { ascending: false }));
    const latest = new Map<string, any>();
    rows.forEach((r: any) => {
      if (!latest.has(r.name)) latest.set(r.name, r);
    });
    const now = new Date();
    const target = now.getFullYear() * 12 + now.getMonth();
    const ins: any[] = [];
    latest.forEach((b) => {
      const [y, m, d] = b.due_date.split("-").map(Number);
      let idx = y * 12 + (m - 1);
      while (idx < target) {
        idx++;
        const yy = Math.floor(idx / 12),
          mm = idx % 12;
        const last = new Date(yy, mm + 1, 0).getDate();
        ins.push({
          user_id: b.user_id,
          name: b.name,
          amount: b.amount,
          recurring: true,
          due_date: `${yy}-${String(mm + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`,
        });
      }
    });
    if (ins.length) await s.from("bills").upsert(ins, { onConflict: "user_id,name,due_date", ignoreDuplicates: true });
  })().finally(() => setTimeout(() => (recurLock = null), 5000));
  return recurLock;
}
