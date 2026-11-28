"use client";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ok, sb } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { MONTHS, fmtDate, monthRange, pad, rupiah } from "@/lib/format";
import { Skeleton } from "./ui";

export default function Calendar({ m, y }: { m: number; y: number }) {
  const [sel, setSel] = useState<string | null>(null);

  const { data, loading } = useData(
    async () => {
      const { from, to } = monthRange(y, m);
      const s = sb();
      const [i, e, b, r] = await Promise.all([
        s.from("incomes").select("name,amount,income_date").gte("income_date", from).lt("income_date", to),
        s.from("expenses").select("name,amount,expense_date,is_mandatory").gte("expense_date", from).lt("expense_date", to),
        s
          .from("bills_view")
          .select("name,amount,remaining,due_date,display_status")
          .gte("due_date", from)
          .lt("due_date", to),
        s
          .from("savings_reminders")
          .select("name,remind_date,remind_time,status")
          .gte("remind_date", from)
          .lt("remind_date", to),
      ]);
      return { i: ok(i), e: ok(e), b: ok(b), r: ok(r) };
    },
    [m, y]
  );

  const map = useMemo(() => {
    const mp: Record<string, any[]> = {};
    const add = (d: string, x: any) => (mp[d] ||= []).push(x);
    data?.i.forEach((x: any) => add(x.income_date, { t: "in", label: x.name, v: `+${rupiah(x.amount)}` }));
    data?.e.forEach((x: any) => add(x.expense_date, { t: "out", label: x.name, v: `-${rupiah(x.amount)}` }));
    data?.b.forEach((x: any) =>
      add(x.due_date, {
        t: "bill",
        label: `Jatuh tempo: ${x.name}`,
        v: `${rupiah(x.remaining)} · ${
          { paid: "lunas", partial: "sebagian", unpaid: "belum dibayar", overdue: "terlambat" }[
            x.display_status as "paid"
          ]
        }`,
      })
    );
    data?.r.forEach((x: any) =>
      add(x.remind_date, {
        t: "sav",
        label: `Menabung: ${x.name}`,
        v: `${String(x.remind_time).slice(0, 5)} · ${x.status}`,
      })
    );
    return mp;
  }, [data]);

  const first = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const dot = { in: "bg-emerald-400", out: "bg-rose-400", bill: "bg-amber-400", sav: "bg-sky-400" } as const;

  if (loading) return <Skeleton className="h-80 !rounded-3xl" />;

  return (
    <div className="glass p-3 sm:p-4 rounded-xl sm:rounded-2xl">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
          Kalender · {MONTHS[m - 1]} {y}
        </h3>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
          <div key={d} className="py-0.5">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: first }, (_, i) => (
          <div key={"b" + i} className="aspect-square" />
        ))}

        {Array.from({ length: days }, (_, i) => {
          const d = `${y}-${pad(m)}-${pad(i + 1)}`;
          const ev = map[d] ?? [];
          const types = Array.from(new Set(ev.map((x) => x.t))) as (keyof typeof dot)[];
          const isSelected = sel === d;

          return (
            <motion.button
              whileTap={{ scale: 0.9 }}
              key={d}
              onClick={() => setSel(isSelected ? null : d)}
              className={`flex aspect-square flex-col items-center justify-center rounded-xl text-xs sm:text-sm font-semibold transition ${
                isSelected
                  ? "bg-brand text-white shadow-md shadow-violet-500/30"
                  : "hover:bg-violet-100 dark:hover:bg-white/10"
              }`}
            >
              <span>{i + 1}</span>
              <span className="mt-0.5 flex gap-0.5">
                {types.map((t) => (
                  <i key={t} className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : dot[t]}`} />
                ))}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap gap-2 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 border-t border-violet-100/60 dark:border-white/5 pt-2.5">
        <span className="flex items-center gap-1">
          <i className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Pemasukan
        </span>
        <span className="flex items-center gap-1">
          <i className="h-1.5 w-1.5 rounded-full bg-rose-400" />
          Pengeluaran
        </span>
        <span className="flex items-center gap-1">
          <i className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Tagihan
        </span>
        <span className="flex items-center gap-1">
          <i className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          Pengingat
        </span>
      </div>

      {/* Selected Day Activities */}
      {sel && (
        <div className="mt-3 space-y-1.5 rounded-xl bg-violet-50/70 p-2.5 dark:bg-white/5">
          <div className="flex items-center justify-between pb-1 border-b border-violet-200/50 dark:border-white/10">
            <p className="text-xs font-bold text-brand">{fmtDate(sel)}</p>
            <button onClick={() => setSel(null)} className="text-[10px] text-slate-400 hover:text-slate-600">
              Tutup
            </button>
          </div>

          {(map[sel] ?? []).length === 0 ? (
            <p className="text-xs text-slate-500 py-1">Tidak ada catatan aktivitas di tanggal ini.</p>
          ) : (
            map[sel].map((x, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <i className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot[x.t as keyof typeof dot]}`} />
                <span className="flex-1 truncate font-medium text-slate-700 dark:text-slate-200">
                  {x.label}
                </span>
                <span className="font-semibold">{x.v}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
