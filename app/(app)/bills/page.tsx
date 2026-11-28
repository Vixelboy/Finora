"use client";
import { useState } from "react";
import { ChevronDown, Plus, Repeat, Calendar, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";
import { ok, refresh, sb, uid } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { MONTHS, fmtDate, monthRange, rupiah, sum, today } from "@/lib/format";
import { Empty, ListSkeleton, Modal, MonthFilter, PageHead, Progress } from "@/components/ui";
import { BillForm, PayForm } from "@/components/forms";

const ST: Record<string, { label: string; bg: string; icon: any }> = {
  unpaid: {
    label: "Belum Dibayar",
    bg: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300",
    icon: Clock,
  },
  partial: {
    label: "Dibayar Sebagian",
    bg: "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
    icon: Clock,
  },
  paid: {
    label: "Lunas",
    bg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    icon: CheckCircle2,
  },
  overdue: {
    label: "Terlambat",
    bg: "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
    icon: AlertTriangle,
  },
};

function History({ billId }: { billId: string }) {
  const { data } = useData(
    async () =>
      ok(await sb().from("bill_payments").select("*").eq("bill_id", billId).order("paid_at", { ascending: false })) as any[],
    [billId]
  );

  const del = async (p: any) => {
    if (!confirm("Batalkan pembayaran ini?")) return;
    const { error } = await sb().from("bill_payments").delete().eq("id", p.id);
    if (error) toast.error(error.message);
    else refresh();
  };

  if (!data?.length) return <p className="pt-2 text-xs opacity-60">Belum ada pembayaran.</p>;

  return (
    <ul className="space-y-1.5 pt-2 text-xs">
      {data.map((p) => (
        <li
          key={p.id}
          className="flex items-center justify-between rounded-xl bg-violet-50/60 p-2 dark:bg-white/5"
        >
          <span>
            {fmtDate(p.paid_at)}
            {p.note ? ` · ${p.note}` : ""}
          </span>
          <span className="font-semibold">
            {rupiah(p.amount)}{" "}
            <button onClick={() => del(p)} className="ml-2 font-normal text-rose-500 hover:underline">
              batalkan
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function BillsPage() {
  const now = new Date();
  const [m, setM] = useState(now.getMonth() + 1);
  const [y, setY] = useState(now.getFullYear());
  const [st, setSt] = useState("");
  const [edit, setEdit] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [pay, setPay] = useState<any>(null);
  const [exp, setExp] = useState<string | null>(null);

  const { data, loading } = useData(
    async () => {
      const { from, to } = monthRange(y, m);
      let q = sb().from("bills_view").select("*").gte("due_date", from).lt("due_date", to).order("due_date");
      if (st) q = q.eq("display_status", st);
      return ok(await q) as any[];
    },
    [m, y, st]
  );

  const lunas = async (b: any) => {
    if (!confirm(`Tandai "${b.name}" lunas? Sisa ${rupiah(b.remaining)} akan dicatat sebagai pembayaran.`)) return;
    const { error } = await sb().from("bill_payments").insert({
      user_id: await uid(),
      bill_id: b.id,
      amount: b.remaining,
      paid_at: today(),
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Lunas 🎉");
      refresh();
    }
  };

  const del = async (b: any) => {
    if (!confirm(`Hapus tagihan "${b.name}" beserta pembayarannya?`)) return;
    const { error } = await sb().from("bills").delete().eq("id", b.id);
    if (error) toast.error(error.message);
    else refresh();
  };

  const total = sum(data);
  const paid = sum(data, "paid_amount");

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      {/* PAGE HEADER */}
      <PageHead title="Tagihan" subtitle="Pengingat tagihan rutin & jatuh tempo">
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

      {/* SUMMARY BANNER */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="glass p-2.5 rounded-xl sm:rounded-2xl">
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Total Tagihan</p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold">{rupiah(total)}</p>
        </div>
        <div className="glass p-2.5 rounded-xl sm:rounded-2xl">
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Sudah Dibayar</p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-emerald-500">{rupiah(paid)}</p>
        </div>
        <div className="glass p-2.5 rounded-xl sm:rounded-2xl ring-1 ring-rose-400/30">
          <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Sisa Tagihan</p>
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-rose-500">{rupiah(total - paid)}</p>
        </div>
      </div>

      {/* FILTER STATUS TABS */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {[
          { key: "", label: "Semua Status" },
          { key: "unpaid", label: "Belum Dibayar" },
          { key: "partial", label: "Sebagian" },
          { key: "overdue", label: "Terlambat" },
          { key: "paid", label: "Lunas" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSt(tab.key)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition active:scale-95 ${
              st === tab.key
                ? "bg-brand text-white shadow-sm"
                : "border border-violet-100/80 bg-white/60 text-slate-600 hover:bg-violet-50 dark:border-white/5 dark:bg-white/5 dark:text-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* BILLS LIST */}
      {loading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        <Empty emoji="🧾" text={`Tidak ada tagihan untuk ${MONTHS[m - 1]} ${y}.`} />
      ) : (
        <div className="space-y-2.5">
          {data.map((b) => {
            const stInfo = ST[b.display_status] || ST.unpaid;
            const StIcon = stInfo.icon;
            const pct = Math.min(100, Math.round((Number(b.paid_amount) / Number(b.amount)) * 100));

            return (
              <div key={b.id} className="glass space-y-2.5 p-3 rounded-xl sm:rounded-2xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                      <span>{b.name}</span>
                      {b.recurring && (
                        <span className="flex items-center gap-0.5 rounded-md bg-violet-100 px-1.5 py-0.5 text-[9px] font-semibold text-violet-700 dark:bg-white/10 dark:text-violet-300">
                          <Repeat size={9} />
                          Rutin
                        </span>
                      )}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <Calendar size={11} />
                      <span>Jatuh tempo {fmtDate(b.due_date)}</span>
                    </p>
                  </div>

                  <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] sm:text-xs font-bold ${stInfo.bg}`}>
                    <StIcon size={12} />
                    <span>{stInfo.label}</span>
                  </span>
                </div>

                <Progress value={pct} />

                <div className="grid grid-cols-3 text-[11px] sm:text-xs">
                  <div>
                    <span className="text-slate-400">Total</span>
                    <p className="font-bold">{rupiah(b.amount)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Dibayar</span>
                    <p className="font-bold text-emerald-500">{rupiah(b.paid_amount)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Sisa</span>
                    <p className="font-bold text-rose-500">{rupiah(b.remaining)}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-violet-100/60 dark:border-white/5 text-xs">
                  {b.status !== "paid" && (
                    <>
                      <button
                        onClick={() => setPay(b)}
                        className="btn !px-3 !py-1 !text-xs font-bold"
                      >
                        Bayar Sebagian
                      </button>
                      <button
                        onClick={() => lunas(b)}
                        className="rounded-xl border border-violet-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-slate-700 transition active:scale-95 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                      >
                        Tandai Lunas
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => {
                      setEdit(b);
                      setOpen(true);
                    }}
                    className="px-2 py-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => del(b)}
                    className="px-2 py-1 text-rose-500 hover:underline"
                  >
                    Hapus
                  </button>

                  <button
                    onClick={() => setExp(exp === b.id ? null : b.id)}
                    className="ml-auto flex items-center gap-1 text-[11px] text-slate-500 opacity-80 hover:opacity-100"
                  >
                    <span>Riwayat</span>
                    <ChevronDown size={13} className={exp === b.id ? "rotate-180 transition-transform" : "transition-transform"} />
                  </button>
                </div>

                {exp === b.id && <History billId={b.id} />}
              </div>
            );
          })}
        </div>
      )}

      {/* MODALS */}
      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Edit Tagihan" : "Tambah Tagihan"}>
        <BillForm key={edit?.id ?? "new"} initial={edit} onDone={() => setOpen(false)} />
      </Modal>

      <Modal open={!!pay} onClose={() => setPay(null)} title={`Bayar Tagihan: ${pay?.name ?? ""}`}>
        {pay && <PayForm bill={pay} onDone={() => setPay(null)} />}
      </Modal>
    </div>
  );
}
