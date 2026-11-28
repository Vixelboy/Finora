import { z } from "zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { monthRange } from "@/lib/format";
import { initDemoStore } from "./demo-data";

export const isDemoMode = () => {
  if (typeof window === "undefined") return false;
  return (
    document.cookie.includes("finora_demo=true") ||
    localStorage.getItem("finora_demo") === "true" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder")
  );
};

function createMockClient() {
  initDemoStore();

  const getTable = (t: string) => {
    try {
      return JSON.parse(localStorage.getItem(`finora_demo_${t}`) || "[]");
    } catch {
      return [];
    }
  };

  const setTable = (t: string, data: any) => {
    localStorage.setItem(`finora_demo_${t}`, JSON.stringify(data));
  };

  return {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "demo-user-id" } } } }),
      getUser: async () => ({ data: { user: { id: "demo-user-id", email: "demo@finora.app" } } }),
      signOut: async () => {
        document.cookie = "finora_demo=; path=/; max-age=0";
        localStorage.removeItem("finora_demo");
      },
    },
    rpc: async (fn: string) => {
      if (fn === "my_balance") {
        const inc = getTable("incomes").reduce((a: number, b: any) => a + Number(b.amount || 0), 0);
        const exp = getTable("expenses").reduce((a: number, b: any) => a + Number(b.amount || 0), 0);
        return { data: inc - exp, error: null };
      }
      return { data: 0, error: null };
    },
    from: (table: string) => {
      let tName = table;
      if (tName === "bills_view") tName = "bills";
      if (tName === "expense_categories") tName = "categories";
      if (tName === "savings_reminders") tName = "savings";

      let rows = [...getTable(tName)];

      const query: any = {
        select: (_cols?: string, opts?: any) => {
          if (opts?.count === "exact" && opts?.head) {
            const count = rows.filter((r) => !r.is_read).length;
            return {
              count,
              data: null,
              error: null,
              then: (fn: any) => fn({ count, data: null, error: null }),
            };
          }
          return query;
        },
        eq: (col: string, val: any) => {
          rows = rows.filter((r) => r[col] == val);
          return query;
        },
        neq: (col: string, val: any) => {
          rows = rows.filter((r) => r[col] != val);
          return query;
        },
        gte: (col: string, val: any) => {
          rows = rows.filter((r) => r[col] >= val);
          return query;
        },
        lte: (col: string, val: any) => {
          rows = rows.filter((r) => r[col] <= val);
          return query;
        },
        lt: (col: string, val: any) => {
          rows = rows.filter((r) => r[col] < val);
          return query;
        },
        ilike: (col: string, val: string) => {
          const clean = val.replace(/%/g, "").toLowerCase();
          rows = rows.filter((r) => String(r[col] || "").toLowerCase().includes(clean));
          return query;
        },
        order: (col: string, opts?: { ascending?: boolean }) => {
          const asc = opts?.ascending ?? true;
          rows.sort((a, b) =>
            asc ? String(a[col]).localeCompare(String(b[col])) : String(b[col]).localeCompare(String(a[col]))
          );
          return query;
        },
        limit: (n: number) => {
          rows = rows.slice(0, n);
          return query;
        },
        range: (start: number, end: number) => {
          rows = rows.slice(start, end + 1);
          return Promise.resolve({ data: rows, error: null });
        },
        single: async () => {
          if (tName === "profiles") {
            const prof = JSON.parse(localStorage.getItem("finora_demo_profile") || "{}");
            return { data: prof, error: null };
          }
          return { data: rows[0] || null, error: null };
        },
        maybeSingle: async () => {
          if (tName === "profiles") {
            const prof = JSON.parse(localStorage.getItem("finora_demo_profile") || "{}");
            return { data: prof, error: null };
          }
          return { data: rows[0] || null, error: null };
        },
        insert: async (itemOrItems: any) => {
          const items = Array.isArray(itemOrItems) ? itemOrItems : [itemOrItems];
          const newRows = items.map((x) => ({
            ...x,
            id: x.id || `demo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          }));
          const current = getTable(tName);
          setTable(tName, [...newRows, ...current]);
          return { data: newRows, error: null };
        },
        upsert: async (itemOrItems: any) => {
          const items = Array.isArray(itemOrItems) ? itemOrItems : [itemOrItems];
          const current = getTable(tName);
          const updated = [...current];
          items.forEach((it) => {
            const idx = updated.findIndex(
              (x) =>
                x.id === it.id ||
                (x.category_id &&
                  x.category_id === it.category_id &&
                  x.month === it.month &&
                  x.year === it.year)
            );
            if (idx >= 0) updated[idx] = { ...updated[idx], ...it };
            else updated.unshift({ ...it, id: it.id || `demo-${Date.now()}` });
          });
          setTable(tName, updated);
          return { data: items, error: null };
        },
        update: (patch: any) => ({
          eq: async (col: string, val: any) => {
            if (tName === "profiles") {
              const prof = JSON.parse(localStorage.getItem("finora_demo_profile") || "{}");
              const next = { ...prof, ...patch };
              localStorage.setItem("finora_demo_profile", JSON.stringify(next));
              return { data: next, error: null };
            }
            const current = getTable(tName);
            const next = current.map((x: any) => (x[col] == val ? { ...x, ...patch } : x));
            setTable(tName, next);
            return { data: next, error: null };
          },
        }),
        delete: () => ({
          eq: async (col: string, val: any) => {
            const current = getTable(tName);
            const next = current.filter((x: any) => x[col] != val);
            setTable(tName, next);
            return { data: next, error: null };
          },
          not: async () => {
            setTable(tName, []);
            return { data: [], error: null };
          },
        }),
        then: (resolve: any) => resolve({ data: rows, error: null }),
      };

      return query;
    },
  };
}

export const sb = () => {
  if (isDemoMode()) {
    return createMockClient() as any;
  }
  return createClient();
};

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
  return data.session?.user?.id ?? "demo-user-id";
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
  if (isDemoMode()) return Promise.resolve();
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
