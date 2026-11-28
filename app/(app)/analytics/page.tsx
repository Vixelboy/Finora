"use client";
import { useMemo, useState } from "react";
import { Download, FileText, TrendingUp, Flame } from "lucide-react";
import { fetchAll, sb } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { MONTHS, addDays, monthRange, rupiah, sum, today, weekRange, yearRange } from "@/lib/format";
import { downloadCSV, downloadPDF } from "@/lib/export";
import { CategoryPie, FlowChart } from "@/components/Charts";
import { Empty, MonthFilter, PageHead, Skeleton } from "@/components/ui";

type T = "day" | "week" | "month" | "year";
const LABEL: Record<T, string> = { day: "Harian", week: "Mingguan", month: "Bulanan", year: "Tahunan" };

export default function Analytics() {
  const n = new Date();
  const [t, setT] = useState<T>("month");
  const [anchor, setAnchor] = useState(today());
  const [m, setM] = useState(n.getMonth() + 1);
  const [y, setY] = useState(n.getFullYear());

  const range = useMemo(
    () =>
      t === "day"
        ? { from: anchor, to: addDays(anchor, 1) }
        : t === "week"
        ? weekRange(anchor)
        : t === "month"
        ? monthRange(y, m)
        : yearRange(y),
    [t, anchor, m, y]
  );

  const title =
    t === "day"
      ? anchor
      : t === "week"
      ? `${range.from} s/d ${addDays(range.to, -1)}`
      : t === "month"
      ? `${MONTHS[m - 1]} ${y}`
      : String(y);

  const { data, loading } = useData(async () => {
    const s = sb();
    const yr = yearRange(y);
    const [inc, exp, yi, ye] = await Promise.all([
      fetchAll((a, b) =>
        s
          .from("incomes")
          .select("name,amount,income_date,expense_categories(name)")
          .gte("income_date", range.from)
          .lt("income_date", range.to)
          .range(a, b)
      ),
      fetchAll((a, b) =>
        s
          .from("expenses")
          .select("name,amount,expense_date,is_mandatory,period_type,expense_categories(name)")
          .gte("expense_date", range.from)
          .lt("expense_date", range.to)
          .range(a, b)
      ),
      fetchAll((a, b) =>
        s.from("incomes").select("amount,income_date").gte("income_date", yr.from).lt("income_date", yr.to).range(a, b)
      ),
      fetchAll((a, b) =>
        s
          .from("expenses")
          .select("amount,expense_date")
          .gte("expense_date", yr.from)
          .lt("expense_date", yr.to)
          .range(a, b)
      ),
    ]);
    return { inc, exp, yi, ye };
  }, [range.from, range.to, y]);

  const v = useMemo(() => {
    if (!data) return null;
    const { inc, exp } = data;
    const mand = sum(exp.filter((e: any) => e.is_mandatory));
    const cm: Record<string, number> = {};
    exp.forEach((e: any) => {
      const k = e.expense_categories?.name ?? "Tanpa kategori";
      cm[k] = (cm[k] || 0) + Number(e.amount);
    });
    const pie = Object.entries(cm)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    let series: { label: string; income: number; expense: number }[] = [];
    if (t === "week" || t === "month") {
      const days = Math.round((+new Date(range.to) - +new Date(range.from)) / 864e5);
      series = Array.from({ length: days }, (_, i) => ({
        label: addDays(range.from, i).slice(8),
        income: 0,
        expense: 0,
      }));
      inc.forEach(
        (r: any) =>
          (series[Math.round((+new Date(r.income_date) - +new Date(range.from)) / 864e5)].income += Number(r.amount))
      );
      exp.forEach(
        (r: any) =>
          (series[Math.round((+new Date(r.expense_date) - +new Date(range.from)) / 864e5)].expense += Number(r.amount))
      );
    }
    const yearly = MONTHS.map((l) => ({ label: l.slice(0, 3), income: 0, expense: 0 }));
    data.yi.forEach((r: any) => (yearly[Number(r.income_date.slice(5, 7)) - 1].income += Number(r.amount)));
    data.ye.forEach((r: any) => (yearly[Number(r.expense_date.slice(5, 7)) - 1].expense += Number(r.amount)));
    return { income: sum(inc), expense: sum(exp), mand, pie, series, yearly, top: pie[0] };
  }, [data, t, range.from, range.to]);

  const rows = () =>
    data
      ? [
          ...data.inc.map((r: any) => [
            r.income_date,
            "Pemasukan",
            r.name,
            r.expense_categories?.name ?? "",
            r.amount,
            "",
            "",
          ]),
          ...data.exp.map((r: any) => [
            r.expense_date,
            "Pengeluaran",
            r.name,
            r.expense_categories?.name ?? "",
            r.amount,
            r.is_mandatory ? "Wajib" : "Opsional",
            r.period_type,
          ]),
        ].sort((a, b) => String(a[0]).localeCompare(String(b[0])))
      : [];

  const H = ["Tanggal", "Jenis", "Nama", "Kategori", "Nominal", "Prioritas", "Periode"];
  const barData = t === "year" ? v?.yearly : v?.series;

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      {/* PAGE HEADER */}
      <PageHead title="Analytics" subtitle="Analisis tren keuangan & ekspor dokumen">
        <button
          disabled={!data}
          onClick={() => downloadCSV(`finora-${t}-${range.from}.csv`, H, rows())}
          className="glass flex items-center gap-1.5 !rounded-full px-3 py-1.5 text-xs font-semibold"
        >
          <Download size={14} />
          <span>CSV</span>
        </button>
        <button
          disabled={!data}
          onClick={() =>
            v &&
            downloadPDF(
              `finora-${t}-${range.from}.pdf`,
              `Laporan ${LABEL[t]} · ${title}`,
              [
                `Pemasukan: ${rupiah(v.income)}`,
                `Pengeluaran: ${rupiah(v.expense)}`,
                `Selisih: ${rupiah(v.income - v.expense)}`,
                `Wajib: ${rupiah(v.mand)} · Opsional: ${rupiah(v.expense - v.mand)}`,
              ],
              H,
              rows().map((r) => [...r.slice(0, 4), rupiah(r[4] as number), r[5], r[6]])
            )
          }
          className="btn flex items-center gap-1.5 !py-1.5 !px-3 text-xs font-semibold"
        >
          <FileText size={14} />
          <span>PDF</span>
        </button>
      </PageHead>

      {/* PERIOD SELECTOR TABS */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex rounded-full border border-violet-100 bg-white/60 p-0.5 dark:border-white/5 dark:bg-white/5">
          {(Object.keys(LABEL) as T[]).map((k) => (
            <button
              key={k}
              onClick={() => setT(k)}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                t === k ? "bg-brand text-white shadow-sm" : "text-slate-600 dark:text-slate-300 hover:text-brand"
              }`}
            >
              {LABEL[k]}
            </button>
          ))}
        </div>

        {(t === "day" || t === "week") && (
          <input
            type="date"
            value={anchor}
            onChange={(e) => e.target.value && setAnchor(e.target.value)}
            className="input !w-auto !py-1 text-xs"
          />
        )}
        {t === "month" && <MonthFilter m={m} y={y} onChange={(a, b) => { setM(a); setY(b); }} />}
        {t === "year" && (
          <input
            type="number"
            value={y}
            onChange={(e) => setY(Number(e.target.value) || y)}
            className="input !w-20 !py-1 text-xs font-bold"
          />
        )}
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        Periode {LABEL[t].toLowerCase()}: <span className="font-semibold text-slate-700 dark:text-slate-200">{title}</span>
      </p>

      {loading || !v ? (
        <Skeleton className="h-64 !rounded-2xl" />
      ) : (
        <>
          {/* STATS TILES */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="glass p-2.5 sm:p-3 rounded-xl sm:rounded-2xl">
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Total Pemasukan</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-emerald-500">{rupiah(v.income)}</p>
            </div>
            <div className="glass p-2.5 sm:p-3 rounded-xl sm:rounded-2xl">
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Total Pengeluaran</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-rose-500">{rupiah(v.expense)}</p>
            </div>
            <div className="glass p-2.5 sm:p-3 rounded-xl sm:rounded-2xl ring-1 ring-brand/30">
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">⭐ Wajib</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-brand">{rupiah(v.mand)}</p>
            </div>
            <div className="glass p-2.5 sm:p-3 rounded-xl sm:rounded-2xl">
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Opsional</p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                {rupiah(v.expense - v.mand)}
              </p>
            </div>
          </div>

          {v.income === 0 && v.expense === 0 ? (
            <Empty text="Tidak ada data transaksi pada periode ini." />
          ) : (
            <div className="grid gap-2.5 lg:grid-cols-2">
              {t !== "day" && barData && (
                <div className="glass p-3 sm:p-4 rounded-xl sm:rounded-2xl">
                  <h3 className="mb-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    {t === "year" ? "Perbandingan Per Bulan" : "Aktivitas Harian"}
                  </h3>
                  <FlowChart data={barData} />
                </div>
              )}

              <div className="glass p-3 sm:p-4 rounded-xl sm:rounded-2xl">
                <h3 className="mb-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">Kategori Pengeluaran</h3>
                {v.pie.length ? (
                  <CategoryPie data={v.pie} />
                ) : (
                  <p className="py-12 text-center text-xs opacity-60">Belum ada pengeluaran.</p>
                )}
                {v.top && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                    <Flame size={15} className="text-amber-500 shrink-0" />
                    <span>
                      Kategori paling boros: <b>{v.top.name}</b> ({rupiah(v.top.value)})
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="glass p-3 sm:p-4 rounded-xl sm:rounded-2xl">
            <h3 className="mb-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
              Tren Arus Kas Tahunan · {y}
            </h3>
            <FlowChart data={v.yearly} />
          </div>
        </>
      )}
    </div>
  );
}
