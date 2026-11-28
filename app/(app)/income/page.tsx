"use client";
import { useState } from "react";
import { Plus, Tags, Search, Filter, X } from "lucide-react";
import { toast } from "sonner";
import { ok, refresh, sb } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { fmtDate, rupiah, sum } from "@/lib/format";
import { Empty, ListSkeleton, Modal, PageHead, TxRow } from "@/components/ui";
import { CategoryManager, IncomeForm, useCats } from "@/components/forms";

export default function IncomePage() {
  const [f, setF] = useState({ q: "", from: "", to: "", cat: "" });
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [cm, setCm] = useState(false);

  const { data: cats } = useCats("income");

  const { data, loading } = useData(async () => {
    let q = sb()
      .from("incomes")
      .select("*,expense_categories(name)")
      .order("income_date", { ascending: false })
      .limit(500);

    if (f.q) q = q.ilike("name", `%${f.q.replace(/[%_]/g, "")}%`);
    if (f.from) q = q.gte("income_date", f.from);
    if (f.to) q = q.lte("income_date", f.to);
    if (f.cat) q = q.eq("category_id", f.cat);

    return ok(await q) as any[];
  }, [f]);

  const del = async (r: any) => {
    if (!confirm(`Hapus "${r.name}"?`)) return;
    const { error } = await sb().from("incomes").delete().eq("id", r.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Dihapus");
      refresh();
    }
  };

  const total = sum(data);
  const activeFilterCount = (f.from ? 1 : 0) + (f.to ? 1 : 0) + (f.cat ? 1 : 0);

  const resetFilter = () => {
    setF({ ...f, from: "", to: "", cat: "" });
  };

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      {/* PAGE HEADER */}
      <PageHead title="Pemasukan" subtitle="Catatan arus kas masuk & pendapatan">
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

      {/* SUMMARY BANNER */}
      <div className="glass flex items-center justify-between p-3 rounded-xl sm:rounded-2xl">
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Pemasukan Tercatat</p>
          <p className="mt-0.5 text-base sm:text-lg font-bold text-emerald-500">{rupiah(total)}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
          {data ? data.length : 0} Transaksi
        </div>
      </div>

      {/* SEARCH & FILTER CONTROLS */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            placeholder="Cari pemasukan…"
            value={f.q}
            onChange={(e) => setF({ ...f, q: e.target.value })}
            className="input !pl-9 !py-1.5 text-xs"
          />
          {f.q && (
            <button
              onClick={() => setF({ ...f, q: "" })}
              aria-label="Bersihkan pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFilterDrawer(!showFilterDrawer)}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
            activeFilterCount > 0
              ? "border-brand bg-brand text-white shadow-sm"
              : "border-violet-200 bg-white/70 text-slate-700 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          }`}
        >
          <Filter size={14} />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-brand">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* EXPANDABLE FILTER DRAWER */}
      {showFilterDrawer && (
        <div className="glass space-y-2.5 p-3 rounded-xl">
          <div className="flex items-center justify-between pb-1 border-b border-violet-100 dark:border-white/10">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Filter Lanjutan</span>
            {activeFilterCount > 0 && (
              <button onClick={resetFilter} className="text-xs font-medium text-rose-500 hover:underline">
                Reset Filter
              </button>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-medium opacity-70">Dari Tanggal</label>
              <input
                type="date"
                aria-label="Dari tanggal"
                value={f.from}
                onChange={(e) => setF({ ...f, from: e.target.value })}
                className="input !py-1 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium opacity-70">Sampai Tanggal</label>
              <input
                type="date"
                aria-label="Sampai tanggal"
                value={f.to}
                onChange={(e) => setF({ ...f, to: e.target.value })}
                className="input !py-1 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium opacity-70">Kategori</label>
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
        </div>
      )}

      {/* TRANSACTION LIST */}
      {loading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        <Empty emoji="💸" text="Belum ada pemasukan. Catat pemasukan pertamamu!" />
      ) : (
        <div className="space-y-1.5 sm:space-y-2">
          {data.map((r) => (
            <TxRow
              key={r.id}
              tone="in"
              title={r.name}
              amount={r.amount}
              sub={`${fmtDate(r.income_date)} · ${r.expense_categories?.name ?? "Tanpa kategori"}${
                r.note ? " · " + r.note : ""
              }`}
              onEdit={() => {
                setEdit(r);
                setOpen(true);
              }}
              onDelete={() => del(r)}
            />
          ))}
        </div>
      )}

      {/* MODALS */}
      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Edit Pemasukan" : "Tambah Pemasukan"}>
        <IncomeForm key={edit?.id ?? "new"} initial={edit} onDone={() => setOpen(false)} />
      </Modal>

      <Modal open={cm} onClose={() => setCm(false)} title="Kelola Kategori Pemasukan">
        <CategoryManager kind="income" />
      </Modal>
    </div>
  );
}
