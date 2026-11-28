"use client";
import { useState } from "react";
import { BellRing, Plus, PiggyBank, Calendar, Clock, Check, FastForward } from "lucide-react";
import { toast } from "sonner";
import { ok, refresh, sb } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { addDays, dstr, fmtDate, rupiah, today } from "@/lib/format";
import { Empty, ListSkeleton, Modal, PageHead } from "@/components/ui";
import { SavingForm } from "@/components/forms";

const FREQ = {
  once: "Sekali Saja",
  daily: "Harian",
  weekly: "Mingguan",
  monthly: "Bulanan",
} as const;

function nextDate(d: string, f: string) {
  let n = d;
  const t = today();
  do {
    if (f === "daily") n = addDays(n, 1);
    else if (f === "weekly") n = addDays(n, 7);
    else {
      const x = new Date(n + "T00:00:00");
      x.setMonth(x.getMonth() + 1);
      n = dstr(x);
    }
  } while (n <= t);
  return n;
}

export default function SavingsPage() {
  const [edit, setEdit] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState(typeof Notification !== "undefined" ? Notification.permission : "denied");

  const { data, loading } = useData(
    async () => ok(await sb().from("savings_reminders").select("*").order("remind_date")) as any[],
    []
  );

  const mark = async (r: any, status: "done" | "skipped") => {
    const patch =
      r.frequency === "once"
        ? { status }
        : { remind_date: nextDate(r.remind_date, r.frequency), status: "pending" };
    const { error } = await sb().from("savings_reminders").update(patch).eq("id", r.id);
    if (error) toast.error(error.message);
    else {
      toast.success(status === "done" ? "Mantap, sudah menabung 💜" : "Dilewati");
      refresh();
    }
  };

  const toggle = async (r: any) => {
    await sb().from("savings_reminders").update({ is_active: !r.is_active }).eq("id", r.id);
    refresh();
  };

  const del = async (r: any) => {
    if (!confirm("Hapus pengingat ini?")) return;
    await sb().from("savings_reminders").delete().eq("id", r.id);
    refresh();
  };

  const ask = async () => {
    if (!("Notification" in window)) return toast.error("Perangkat tidak mendukung notifikasi");
    setPerm(await Notification.requestPermission());
  };

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      {/* PAGE HEADER */}
      <PageHead title="Tabungan" subtitle="Pengingat rutin menabung untuk masa depan">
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

      <div className="glass flex items-start gap-2.5 p-2.5 rounded-xl text-xs text-slate-600 dark:text-slate-300">
        <PiggyBank size={16} className="shrink-0 text-brand mt-0.5" />
        <p>
          Fitur ini adalah <b>pengingat disiplin menabung</b>. Finora tidak memindahkan saldo bank sungguhan.
        </p>
      </div>

      {perm !== "granted" && (
        <button
          onClick={ask}
          className="glass flex w-full items-center justify-center gap-2 !rounded-xl p-2.5 text-xs font-bold text-brand transition active:scale-95 hover:bg-violet-50"
        >
          <BellRing size={15} />
          <span>Aktifkan Notifikasi Menabung di Browser/HP</span>
        </button>
      )}

      {/* LIST OF SAVING REMINDERS */}
      {loading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        <Empty emoji="🐷" text="Belum ada target pengingat menabung. Mulai tetapkan tujuanmu!" />
      ) : (
        <div className="space-y-2.5">
          {data.map((r) => {
            const isPending = r.status === "pending";
            return (
              <div
                key={r.id}
                className={`glass space-y-2.5 p-3 rounded-xl sm:rounded-2xl transition ${r.is_active ? "" : "opacity-50"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                      {r.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Calendar size={11} />
                        {fmtDate(r.remind_date)}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock size={11} />
                        {String(r.remind_time).slice(0, 5)}
                      </span>
                      <span>•</span>
                      <span className="font-medium text-brand">
                        {FREQ[r.frequency as keyof typeof FREQ]}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] sm:text-xs font-bold ${
                      r.status === "done"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : r.status === "skipped"
                        ? "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                    }`}
                  >
                    {{ pending: "Menunggu", done: "Selesai", skipped: "Dilewati" }[r.status as "done"]}
                  </span>
                </div>

                {r.target_amount && (
                  <div className="rounded-lg bg-violet-50/70 p-2 text-xs dark:bg-white/5">
                    <span className="text-slate-500 dark:text-slate-400">Target Disisihkan: </span>
                    <b className="font-bold text-brand">{rupiah(r.target_amount)}</b>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-violet-100/60 dark:border-white/5 text-xs">
                  {isPending && (
                    <>
                      <button
                        onClick={() => mark(r, "done")}
                        className="btn flex items-center gap-1 !px-3 !py-1 !text-xs font-bold"
                      >
                        <Check size={13} />
                        <span>Sudah Nabung</span>
                      </button>
                      <button
                        onClick={() => mark(r, "skipped")}
                        className="rounded-xl border border-violet-200 bg-white/70 px-2.5 py-1 text-xs font-semibold text-slate-600 transition active:scale-95 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                      >
                        <FastForward size={13} className="inline mr-1" />
                        Lewati
                      </button>
                    </>
                  )}

                  <label className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 ml-1">
                    <input
                      type="checkbox"
                      checked={r.is_active}
                      onChange={() => toggle(r)}
                      className="h-3.5 w-3.5 rounded accent-brand"
                    />
                    <span>Aktif</span>
                  </label>

                  <button
                    onClick={() => {
                      setEdit(r);
                      setOpen(true);
                    }}
                    className="ml-auto px-2 py-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Edit
                  </button>
                  <button onClick={() => del(r)} className="px-2 py-1 text-rose-500 hover:underline">
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL */}
      <Modal open={open} onClose={() => setOpen(false)} title={edit ? "Edit Pengingat" : "Tambah Pengingat Menabung"}>
        <SavingForm key={edit?.id ?? "new"} initial={edit} onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}
