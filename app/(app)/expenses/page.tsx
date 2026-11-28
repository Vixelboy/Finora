"use client";
import { useState } from "react";
import { Plus, Tags, Search, Filter, X } from "lucide-react";
import { toast } from "sonner";
import { ok, refresh, sb } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { fmtDate, rupiah, sum } from "@/lib/format";
import { Empty, ListSkeleton, Modal, PageHead, TxRow } from "@/components/ui";
import { CategoryManager, ExpenseForm, useCats } from "@/components/forms";

const PER = { daily: "Harian", weekly: "Mingguan", monthly: "Bulanan" } as const;

export default function ExpensesPage() {
  const [f, setF] = useState({ q: "", from: "", to: "", cat: "", mand: "", per: "", prio: false });
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [cm, setCm] = useState(false);

  const { data: cats } = useCats("expense");

  const { data, loading } = useData(async () => {
    let q = sb()
      .from("expenses")
      .select("*,expense_categories(name)")
      .order("expense_date", { ascending: false })
      .limit(500);

    if (f.q) q = q.ilike("name", `%${f.q.replace(/[%_]/g, "")}%`);
    if (f.from) q = q.gte("expense_date", f.from);
    if (f.to) q = q.lte("expense_date", f.to);
    if (f.cat) q = q.eq("category_id", f.cat);
    if (f.mand) q = q.eq("is_mandatory", f.mand === "1");
    if (f.per) q = q.eq("period_type", f.per);

    const rows = ok(await q) as any[];
    return f.prio ? [...rows].sort((a, b) => Number(b.is_mandatory) - Number(a.is_mandatory)) : rows;
  }, [f]);

  const del = async (r: any) => {
    if (!confirm(`Hapus "${r.name}"?`)) return;
    const { error } = await sb().from("expenses").delete().eq("id", r.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Dihapus");
      refresh();
    }
  };

  const mand = sum((data ?? []).filter((r) => r.is_mandatory));
  const total = sum(data);

  const activeFilterCount =
    (f.from ? 1 : 0) +
    (f.to ? 1 : 0) +
    (f.cat ? 1 : 0) +
    (f.per ? 1 : 0) +
    (f.prio ? 1 : 0);

  const resetFilter = () => {
    setF({ ...f, from: "", to: "", cat: "", per: "", prio: false });
  };

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      {/* PAGE HEADER */}
      <PageHead title="Pengeluaran" subtitle="Catatan belanja & pos harian">
        <button
          onClick={() => setCm(true)}
          className="glass flex items-center gap-1.5 !rounded-full px-3 py-1.5 text-xs font-semibold"
        >
          <Tags size={14} />
          <span>Kategori</span>
        </button>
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

      {/* SUMMARY METRICS PILLS */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 text-center">
        <div className="glass p-2 sm:p-2.5 rounded-xl">
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Total Pengeluaran</p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-rose-500">{rupiah(total)}</p>
        </div>
        <div className="glass p-2 sm:p-2.5 rounded-xl ring-1 ring-brand/40">
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">⭐ Pos Wajib</p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-brand">{rupiah(mand)}</p>
        </div>
        <div className="glass p-2 sm:p-2.5 rounded-xl">
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Pos Opsional</p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
            {rupiah(total - mand)}
          </p>
        </div>
      </div>

      {/* SEARCH & FILTER CONTROLS */}
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            placeholder="Cari pengeluaran…"
            value={f.q}
            onChange={(e) => setF({ ...f, q: e.target.value })}
            className="input !pl-8.5 !py-1.5 text-xs"
          />
          {f.q && (
            <button
              onClick={() => setF({ ...f, q: "" })}
              aria-label="Bersihkan"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
            activeFilterCount > 0
              ? "border-brand bg-brand text-white shadow-sm"
              : "border-violet-200 bg-white/70 text-slate-700 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          }`}
        >
          <Filter size={14} />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="grid h-3.5 min-w-3.5 place-items-center rounded-full bg-white px-1 text-[9px] font-bold text-brand">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* QUICK SEGMENTED TABS */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar py-0.5">
        {[
          { label: "Semua", val: "" },
          { label: "⭐ Wajib Saja", val: "1" },
          { label: "Opsional Saja", val: "0" },
        ].map((tab) => (
          <button
            key={tab.val}
            onClick={() => setF({ ...f, mand: tab.val })}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-75 active:scale-95 ${
              f.mand === tab.val
                ? "bg-brand text-white shadow-sm"
                : "border border-violet-100/80 bg-white/60 text-slate-600 hover:bg-violet-50 dark:border-white/5 dark:bg-white/5 dark:text-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* EXPANDABLE FILTER DRAWER */}
      {showFilterDrawer && (
        <div className="glass space-y-2 p-3 rounded-xl">
          <div className="flex items-center justify-between pb-1 border-b border-violet-100 dark:border-white/10">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Filter Lanjutan</span>
            {activeFilterCount > 0 && (
              <button onClick={resetFilter} className="text-[10px] font-medium text-rose-500 hover:underline">
                Reset Filter
              </button>
            )}
          </div>

          <div className="grid gap-1.5 sm:grid-cols-2">
            <div>
              <label className="text-[10px] font-medium opacity-70">Dari Tanggal</label>
              <input
                type="date"
                aria-label="Dari tanggal"
                value={f.from}
                onChange={(e) => setF({ ...f, from: e.target.value })}
                className="input !py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[10px] font-medium opacity-70">Sampai Tanggal</label>
              <input
                type="date"
                aria-label="Sampai tanggal"
                value={f.to}
                onChange={(e) => setF({ ...f, to: e.target.value })}
                className="input !py-1 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-1.5 sm:grid-cols-2">
            <div>
              <label className="text-[10px] font-medium opacity-70">Kategori</label>
              <select
                value={f.cat}
                onChange={(e) => setF({ ...f, cat: e.target.value })}
                className="input !py-1 text-xs"
              >
                <option value="">Semua kategori</option>
                {(cats ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-medium opacity-70">Periode</label>
              <select
                value={f.per}
                onChange={(e) => setF({ ...f, per: e.target.value })}
                className="input !py-1 text-xs"
              >
                <option value="">Semua periode</option>
                <option value="daily">Harian</option>
                <option value="weekly">Mingguan</option>
                <option value="monthly">Bulanan</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={f.prio}
              onChange={(e) => setF({ ...f, prio: e.target.checked })}
              className="h-3.5 w-3.5 rounded accent-brand"
            />
            <span>Prioritaskan pos wajib di atas</span>
          </label>
        </div>
      )}

      {/* TRANSACTION LIST */}
      {loading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        <Empty emoji="🛍️" text="Belum ada pengeluaran yang cocok." />
      ) : (
        <div className="space-y-1.5 sm:space-y-2">
          {data.map((r) => (
            <TxRow
              key={r.id}
              tone="out"
              mandatory={r.is_mandatory}
              title={r.name}
              amount={r.amount}
              sub={`${fmtDate(r.expense_date)} · ${r.expense_categories?.name ?? "Tanpa kategori"} · ${
                PER[r.period_type as keyof typeof PER]
              }${r.note ? " · " + r.note : ""}`}
              extra={
                r.bill_id ? (
                  <span className="mt-0.5 inline-block rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    Pembayaran tagihan
                  </span>
                ) : null
              }
              onEdit={
                r.bill_id
                  ? undefined
                  : () => {
                      setEdit(r);
                      setOpen(true);
                    }
              }
              onDelete={r.bill_id ? undefined : () => del(r)}
            />
          ))}
        </div>
      )}

      {/* MODALS */}
      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Edit Pengeluaran" : "Tambah Pengeluaran"}>
        <ExpenseForm key={edit?.id ?? "new"} initial={edit} onDone={() => setOpen(false)} />
      </Modal>

      <Modal open={cm} onClose={() => setCm(false)} title="Kelola Kategori Pengeluaran">
        <CategoryManager kind="expense" />
      </Modal>
    </div>
  );
}
