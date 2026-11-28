"use client";
import { useState } from "react";
import { Plus, Target, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { ok, refresh, sb, spendByCategory } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { rupiah, sum } from "@/lib/format";
import { Empty, ListSkeleton, Modal, MonthFilter, PageHead, Progress } from "@/components/ui";
import { BudgetForm } from "@/components/forms";

export default function BudgetPage() {
  const now = new Date();
  const [m, setM] = useState(now.getMonth() + 1);
  const [y, setY] = useState(now.getFullYear());
  const [edit, setEdit] = useState<any>(null);
  const [open, setOpen] = useState(false);

  const { data, loading } = useData(
    async () => {
      const [b, sp, p] = await Promise.all([
        sb().from("budgets").select("*,expense_categories(name)").eq("month", m).eq("year", y),
        spendByCategory(y, m),
        sb().from("profiles").select("warn_levels").maybeSingle(),
      ]);
      return {
        budgets: ok(b) as any[],
        spent: sp,
        levels: ((p.data?.warn_levels as number[]) ?? [70, 90, 100]).slice().sort((a, b) => a - b),
      };
    },
    [m, y]
  );

  const del = async (b: any) => {
    if (!confirm("Hapus anggaran ini?")) return;
    const { error } = await sb().from("budgets").delete().eq("id", b.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Anggaran dihapus");
      refresh();
    }
  };

  const totalLimit = data ? sum(data.budgets, "limit_amount") : 0;
  const totalSpent = data
    ? data.budgets.reduce((acc, b) => acc + (data.spent[b.category_id] || 0), 0)
    : 0;

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      {/* PAGE HEADER */}
      <PageHead title="Anggaran" subtitle="Tetapkan limit pengeluaran agar hemat">
        <MonthFilter
          m={m}
          y={y}
          onChange={(a, b) => {
            setM(a);
            setY(b);
          }}
        />
        <button
          onClick={() => {
            setEdit(null);
            setOpen(true);
          }}
          className="btn flex items-center gap-1 !py-1.5 !px-3 text-xs font-semibold"
        >
          <Plus size={15} />
          <span>Tambah</span>
        </button>
      </PageHead>

      {/* OVERALL BUDGET SUMMARY */}
      {data && data.budgets.length > 0 && (
        <div className="glass p-3 rounded-xl sm:rounded-2xl space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Realisasi Total Anggaran</span>
            <span className="font-bold text-brand">
              {totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0}%
            </span>
          </div>
          <Progress value={totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0} />
          <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
            <span>Terpakai: <b className="text-slate-800 dark:text-slate-100">{rupiah(totalSpent)}</b></span>
            <span>Batas: <b className="text-slate-800 dark:text-slate-100">{rupiah(totalLimit)}</b></span>
          </div>
        </div>
      )}

      {/* BUDGET CARDS */}
      {loading || !data ? (
        <ListSkeleton />
      ) : !data.budgets.length ? (
        <Empty emoji="🎯" text="Belum ada anggaran bulan ini. Atur batas pengeluaran per kategori." />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {data.budgets.map((b) => {
            const used = data.spent[b.category_id] || 0;
            const lim = Number(b.limit_amount);
            const pct = Math.min(100, Math.round((used / lim) * 100));
            const hit = data.levels.filter((l: number) => (used / lim) * 100 >= l).pop();

            return (
              <div key={b.id} className="glass space-y-2.5 p-3 rounded-xl sm:rounded-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="grid h-7 w-7 place-items-center rounded-lg bg-violet-100 text-brand dark:bg-white/10 dark:text-violet-300">
                      <Target size={15} />
                    </div>
                    <h3 className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                      {b.expense_categories?.name ?? "Kategori"}
                    </h3>
                  </div>
                  <b
                    className={`text-xs sm:text-sm font-bold ${
                      (used / lim) * 100 >= 100
                        ? "text-rose-500"
                        : (used / lim) * 100 >= 80
                        ? "text-orange-500"
                        : "text-brand"
                    }`}
                  >
                    {Math.round((used / lim) * 100)}%
                  </b>
                </div>

                <Progress value={pct} />

                <div className="grid grid-cols-3 text-[11px] sm:text-xs">
                  <div>
                    <span className="text-slate-400">Batas</span>
                    <p className="font-bold">{rupiah(lim)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Terpakai</span>
                    <p className="font-bold text-slate-700 dark:text-slate-200">{rupiah(used)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Sisa</span>
                    <p className={`font-bold ${lim - used >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
                      {rupiah(Math.max(0, lim - used))}
                    </p>
                  </div>
                </div>

                {hit && (
                  <p
                    className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium ${
                      hit >= 100
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                        : hit >= 90
                        ? "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                    }`}
                  >
                    <AlertTriangle size={12} className="shrink-0" />
                    <span>
                      {hit >= 100
                        ? `Anggaran terlampaui ${rupiah(used - lim)}`
                        : `Pengeluaran mencapai ${hit}% dari batas`}
                    </span>
                  </p>
                )}

                <div className="flex gap-3 pt-1 border-t border-violet-100/60 dark:border-white/5 text-[11px]">
                  <button
                    onClick={() => {
                      setEdit(b);
                      setOpen(true);
                    }}
                    className="font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Edit
                  </button>
                  <button onClick={() => del(b)} className="font-medium text-rose-500 hover:underline">
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL */}
      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Edit Anggaran" : "Tambah Batas Anggaran"}>
        <BudgetForm key={edit?.id ?? "new"} initial={edit} month={m} year={y} onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}
