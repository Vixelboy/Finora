"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Heart,
  Eye,
  EyeOff,
  Plus,
  Receipt,
  Target,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { fetchAll, ok, sb, spendByCategory } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { MONTHS, fmtDate, monthRange, rupiah, sum, today } from "@/lib/format";
import { computeHealth } from "@/lib/health";
import { Empty, MonthFilter, PageHead, Progress, Skeleton } from "@/components/ui";
import { CategoryPie, FlowChart } from "@/components/Charts";
import Calendar from "@/components/Calendar";

export default function Dashboard() {
  const now = new Date();
  const [m, setM] = useState(now.getMonth() + 1);
  const [y, setY] = useState(now.getFullYear());
  const [hideBalance, setHideBalance] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("finora_hide_balance");
    if (saved !== null) setHideBalance(saved === "true");
  }, []);

  const toggleHideBalance = () => {
    const next = !hideBalance;
    setHideBalance(next);
    localStorage.setItem("finora_hide_balance", String(next));
  };

  const triggerQuickAdd = () => {
    window.dispatchEvent(new CustomEvent("finora:open-quick-add"));
  };

  const { data: d, loading } = useData(async () => {
    const s = sb();
    const { from, to } = monthRange(y, m);
    const pm = m === 1 ? 12 : m - 1,
      py = m === 1 ? y - 1 : y;
    const pr = monthRange(py, pm);
    const [bal, inc, exp, prev, bills, budgets, spent] = await Promise.all([
      s.rpc("my_balance"),
      fetchAll((a, b) =>
        s.from("incomes").select("name,amount,income_date").gte("income_date", from).lt("income_date", to).range(a, b)
      ),
      fetchAll((a, b) =>
        s
          .from("expenses")
          .select("name,amount,expense_date,is_mandatory,expense_categories(name)")
          .gte("expense_date", from)
          .lt("expense_date", to)
          .range(a, b)
      ),
      fetchAll((a, b) =>
        s.from("expenses").select("amount").gte("expense_date", pr.from).lt("expense_date", pr.to).range(a, b)
      ),
      s.from("bills_view").select("*").gte("due_date", from).lt("due_date", to),
      s.from("budgets").select("*,expense_categories(name)").eq("month", m).eq("year", y),
      spendByCategory(y, m),
    ]);
    if (bal.error) throw new Error(bal.error.message);
    return {
      balance: Number(bal.data ?? 0),
      inc,
      exp,
      prev,
      bills: ok(bills),
      budgets: ok(budgets).map((b: any) => ({
        name: b.expense_categories?.name ?? "-",
        limit: Number(b.limit_amount),
        used: spent[b.category_id] || 0,
      })),
    };
  }, [m, y]);

  const v = useMemo(() => {
    if (!d) return null;
    const income = sum(d.inc),
      expense = sum(d.exp),
      mandatory = sum(d.exp.filter((e: any) => e.is_mandatory));
    const billTotal = sum(d.bills),
      billPaid = sum(d.bills, "paid_amount");
    const days = new Date(y, m, 0).getDate();
    const series = Array.from({ length: days }, (_, i) => ({ label: String(i + 1), income: 0, expense: 0 }));
    d.inc.forEach((r: any) => {
      const day = Number(String(r.income_date || "").slice(8, 10));
      if (day >= 1 && day <= days && series[day - 1]) {
        series[day - 1].income += Number(r.amount || 0);
      }
    });
    d.exp.forEach((r: any) => {
      const day = Number(String(r.expense_date || "").slice(8, 10));
      if (day >= 1 && day <= days && series[day - 1]) {
        series[day - 1].expense += Number(r.amount || 0);
      }
    });
    const cm: Record<string, number> = {};
    d.exp.forEach((r: any) => {
      const n = r.expense_categories?.name ?? "Tanpa kategori";
      cm[n] = (cm[n] || 0) + Number(r.amount);
    });
    const pie = Object.entries(cm)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const recent = [
      ...d.inc.map((r: any) => ({ ...r, t: "in", date: r.income_date })),
      ...d.exp.map((r: any) => ({ ...r, t: "out", date: r.expense_date })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
    const logged = new Set([...d.inc.map((r: any) => r.income_date), ...d.exp.map((r: any) => r.expense_date)]).size;
    const isNow = y === now.getFullYear() && m === now.getMonth() + 1;
    const t = today();
    const health = computeHealth({
      income,
      expense,
      mandatory,
      prevExpense: d.prev.length ? sum(d.prev) : null,
      txCount: d.inc.length + d.exp.length,
      daysLogged: logged,
      daysElapsed: isNow ? now.getDate() : days,
      budgets: d.budgets,
      unpaidBills: d.bills.filter((b: any) => b.status !== "paid").length,
      overdueBills: d.bills.filter((b: any) => b.display_status === "overdue").length,
      totalBills: d.bills.length,
    });
    return { income, expense, mandatory, billTotal, billPaid, series, pie, recent, health, t };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  const formatNum = (num: number) => (hideBalance ? "Rp ••••••••" : rupiah(num));

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* PAGE HEADER */}
      <PageHead
        title="Ringkasan Finansial"
        subtitle={`Laporan periode ${MONTHS[m - 1]} ${y}`}
      >
        <MonthFilter
          m={m}
          y={y}
          onChange={(a, b) => {
            setM(a);
            setY(b);
          }}
        />
      </PageHead>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-40 sm:h-52 !rounded-2xl" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Skeleton className="h-16 !rounded-xl" />
            <Skeleton className="h-16 !rounded-xl" />
            <Skeleton className="h-16 !rounded-xl" />
            <Skeleton className="h-16 !rounded-xl" />
          </div>
        </div>
      ) : !v || !d ? (
        <div className="clay-card p-6 text-center space-y-3">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Data demo belum termuat</p>
          <p className="text-xs text-slate-500">Klik tombol di bawah untuk menginisialisasi ulang seluruh contoh data demo.</p>
          <button
            onClick={() => {
              if (typeof window !== "undefined") {
                import("@/lib/demo-data").then(({ initDemoStore }) => {
                  initDemoStore(true);
                  location.reload();
                });
              }
            }}
            className="clay-btn !px-4 !py-2 text-xs font-bold cursor-pointer"
          >
            Inisialisasi Data Demo ✨
          </button>
        </div>
      ) : (
        <>
          {/* HERO WALLET BALANCE CARD (3D CLAY AESTHETIC) */}
          <div
            className="clay-hero relative overflow-hidden p-4 sm:p-5 text-white shadow-xl transition-all"
            style={{ background: "var(--clay-theme-gradient)" }}
          >
            {/* Background Decorative Clay Sheen */}
            <div className="pointer-events-none absolute -right-8 -bottom-8 h-36 w-36 rounded-full bg-white/15 blur-lg" />
            <div className="pointer-events-none absolute right-8 top-0 h-20 w-20 rounded-full bg-white/20 blur-md" />

            {/* Top Bar on Card */}
            <div className="flex items-center justify-between pb-1.5">
              <div
                className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: "var(--clay-hero-text-sub, rgba(255,255,255,0.9))" }}
              >
                <Sparkles size={13} className="text-amber-300 drop-shadow-sm" />
                <span>Total Saldo Bersih</span>
              </div>
              <button
                onClick={toggleHideBalance}
                aria-label={hideBalance ? "Tampilkan Saldo" : "Sembunyikan Saldo"}
                className="clay-btn-outline !bg-white/90 hover:!bg-white dark:!bg-slate-900/80 !border-white/80 dark:!border-white/20 !text-slate-800 dark:!text-slate-100 flex items-center gap-1.5 !rounded-full px-3 py-1 text-[11px] font-bold shadow-sm backdrop-blur-md transition-all duration-75 active:scale-90 cursor-pointer"
              >
                {hideBalance ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{hideBalance ? "Buka" : "Tutup"}</span>
              </button>
            </div>

            {/* Big Balance Nominal */}
            <div className="py-0.5">
              <h2
                className="text-2xl sm:text-3xl font-extrabold tracking-tight drop-shadow-sm"
                style={{ color: "var(--clay-hero-text, #ffffff)" }}
              >
                {formatNum(d.balance)}
              </h2>
            </div>

            {/* Inflow & Outflow Chips (High-contrast glass badges that NEVER get washed out) */}
            <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-white/25 pt-2">
              <div className="flex items-center gap-2 rounded-2xl bg-white/90 dark:bg-slate-900/85 p-2 shadow-sm border border-white/70 dark:border-white/10 backdrop-blur-md">
                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-emerald-500 text-white shadow-clay-sm">
                  <ArrowDownRight size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">Pemasukan</p>
                  <p className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400 truncate">+{formatNum(v.income)}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-2xl bg-white/90 dark:bg-slate-900/85 p-2 shadow-sm border border-white/70 dark:border-white/10 backdrop-blur-md">
                <div className="grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-rose-500 text-white shadow-clay-sm">
                  <ArrowUpRight size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">Pengeluaran</p>
                  <p className="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400 truncate">-{formatNum(v.expense)}</p>
                </div>
              </div>
            </div>

            {/* Quick Actions Bar (All 4 buttons are tactile, high-contrast clay buttons) */}
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/25 pt-2.5">
              <button
                onClick={triggerQuickAdd}
                className="clay-btn-outline !bg-white hover:!bg-slate-50 !text-slate-800 dark:!bg-slate-900 dark:!text-white flex flex-1 items-center justify-center gap-1.5 !rounded-2xl py-2 text-xs font-black shadow-sm transition-transform duration-75 active:scale-95 cursor-pointer border border-white/80 dark:border-white/20"
              >
                <Plus size={14} className="text-brand font-black" />
                <span>Catat</span>
              </button>
              <Link
                href="/bills"
                prefetch={true}
                className="clay-btn-outline !bg-white/90 hover:!bg-white dark:!bg-slate-900/80 !text-slate-800 dark:!text-slate-100 flex flex-1 items-center justify-center gap-1.5 !rounded-2xl py-2 text-xs font-extrabold backdrop-blur-md shadow-sm transition-transform duration-75 active:scale-95 cursor-pointer border border-white/70 dark:border-white/15"
              >
                <Receipt size={14} className="text-brand" />
                <span>Tagihan</span>
              </Link>
              <Link
                href="/budget"
                prefetch={true}
                className="clay-btn-outline !bg-white/90 hover:!bg-white dark:!bg-slate-900/80 !text-slate-800 dark:!text-slate-100 flex flex-1 items-center justify-center gap-1.5 !rounded-2xl py-2 text-xs font-extrabold backdrop-blur-md shadow-sm transition-transform duration-75 active:scale-95 cursor-pointer border border-white/70 dark:border-white/15"
              >
                <Target size={14} className="text-brand" />
                <span>Budget</span>
              </Link>
              <Link
                href="/analytics"
                prefetch={true}
                className="clay-btn-outline !bg-white/90 hover:!bg-white dark:!bg-slate-900/80 !text-slate-800 dark:!text-slate-100 flex flex-1 items-center justify-center gap-1.5 !rounded-2xl py-2 text-xs font-extrabold backdrop-blur-md shadow-sm transition-transform duration-75 active:scale-95 cursor-pointer border border-white/70 dark:border-white/15"
              >
                <BarChart3 size={14} className="text-brand" />
                <span>Laporan</span>
              </Link>
            </div>
          </div>

          {/* KEY FINANCIAL METRICS GRID (AUTHENTIC 3D CLAY CARDS) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {/* Sisa Bulan Ini */}
            <div className="clay-card p-3 sm:p-3.5 !rounded-2xl">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sisa Uang Bln Ini</p>
              <p
                className={`mt-1 text-base sm:text-lg font-black tracking-tight ${
                  v.income - v.expense >= 0 ? "text-emerald-500" : "text-rose-500"
                }`}
              >
                {formatNum(v.income - v.expense)}
              </p>
            </div>

            {/* Sisa Tagihan */}
            <div className="clay-card p-3 sm:p-3.5 !rounded-2xl">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Tagihan Belum Lunas</p>
              <p className="mt-1 text-base sm:text-lg font-black tracking-tight text-rose-500">
                {formatNum(v.billTotal - v.billPaid)}
              </p>
            </div>

            {/* Pengeluaran Wajib */}
            <div className="clay-card p-3 sm:p-3.5 !rounded-2xl ring-2 ring-brand/30">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">⭐ Pos Wajib</p>
              <p className="mt-1 text-base sm:text-lg font-black tracking-tight text-brand">
                {formatNum(v.mandatory)}
              </p>
            </div>

            {/* Pengeluaran Opsional */}
            <div className="clay-card p-3 sm:p-3.5 !rounded-2xl">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Pos Opsional</p>
              <p className="mt-1 text-base sm:text-lg font-black tracking-tight text-slate-700 dark:text-slate-200">
                {formatNum(v.expense - v.mandatory)}
              </p>
            </div>
          </div>

          {v.income === 0 && v.expense === 0 && (
            <Empty
              emoji="✨"
              text="Belum ada transaksi bulan ini. Tekan tombol 'Catat' di atas untuk memulai!"
            />
          )}

          {/* FINANCIAL HEALTH & BUDGET SUMMARY */}
          <div className="grid gap-2.5 lg:grid-cols-2">
            {/* Financial Health Widget */}
            <div className="glass space-y-2 p-3.5 sm:p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                  <Heart size={15} className="text-rose-500 fill-rose-500" />
                  Kondisi Keuangan (Health Score)
                </h3>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    (v.health.score ?? 0) >= 75
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                      : (v.health.score ?? 0) >= 50
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                      : "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                  }`}
                >
                  {v.health.label}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-brand tracking-tight">
                  {v.health.score ?? "–"}
                </span>
                <span className="text-[11px] font-medium text-slate-400">/ 100 poin</span>
              </div>

              {v.health.score !== null && <Progress value={v.health.score} />}

              <div className="rounded-xl bg-violet-50/60 p-2.5 text-[11px] dark:bg-white/5 space-y-1">
                {v.health.insights.map((t, idx) => (
                  <p key={idx} className="flex items-start gap-1.5 text-slate-600 dark:text-slate-300">
                    <span className="text-brand font-bold">•</span>
                    <span>{t}</span>
                  </p>
                ))}
              </div>
            </div>

            {/* Ringkasan Anggaran */}
            <div className="glass space-y-2.5 p-3.5 sm:p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">Batas Anggaran Kategori</h3>
                <Link
                  href="/budget"
                  className="flex items-center gap-0.5 text-[11px] font-semibold text-brand hover:underline"
                >
                  <span>Kelola</span>
                  <ChevronRight size={13} />
                </Link>
              </div>

              {d.budgets.length === 0 ? (
                <div className="py-6 text-center text-xs opacity-60">
                  <p>Belum ada anggaran yang diatur bulan ini.</p>
                  <Link
                    href="/budget"
                    className="mt-1.5 inline-block rounded-lg bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-white/10 dark:text-violet-300"
                  >
                    + Buat Anggaran
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {d.budgets.slice(0, 3).map((b: any) => {
                    const pct = (b.used / b.limit) * 100;
                    return (
                      <div key={b.name} className="space-y-0.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{b.name}</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {formatNum(b.used)} / {formatNum(b.limit)} ({Math.round(pct)}%)
                          </span>
                        </div>
                        <Progress value={pct} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* CHARTS (COMPACT HEIGHT ON MOBILE) */}
          <div className="grid gap-2.5 lg:grid-cols-2">
            <div className="glass p-3.5 sm:p-4">
              <h3 className="mb-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">Arus Pemasukan vs Pengeluaran</h3>
              <FlowChart data={v.series} />
            </div>

            <div className="glass p-3.5 sm:p-4">
              <h3 className="mb-2 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">Proporsi Kategori Pengeluaran</h3>
              {v.pie.length ? (
                <CategoryPie data={v.pie} />
              ) : (
                <div className="py-12 text-center text-xs opacity-60">Belum ada data pengeluaran.</div>
              )}
            </div>
          </div>

          {/* TRANSAKSI TERBARU & KALENDER */}
          <div className="grid gap-2.5 lg:grid-cols-2">
            {/* Transaksi Terbaru */}
            <div className="glass space-y-2 p-3.5 sm:p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">Transaksi Terbaru</h3>
                <Link
                  href="/expenses"
                  className="flex items-center gap-0.5 text-[11px] font-semibold text-brand hover:underline"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight size={13} />
                </Link>
              </div>

              {v.recent.length === 0 ? (
                <p className="py-6 text-center text-xs opacity-60">Belum ada transaksi.</p>
              ) : (
                <div className="space-y-1.5">
                  {v.recent.map((r: any, i: number) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl bg-white/60 p-2 dark:bg-white/5 text-xs"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {r.is_mandatory && "⭐ "}
                          {r.name}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{fmtDate(r.date)}</p>
                      </div>
                      <b
                        className={`shrink-0 font-bold ${
                          r.t === "in" ? "text-emerald-500" : "text-rose-500"
                        }`}
                      >
                        {r.t === "in" ? "+" : "-"}
                        {formatNum(r.amount)}
                      </b>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Kalender */}
            <Calendar m={m} y={y} />
          </div>
        </>
      )}
    </div>
  );
}
