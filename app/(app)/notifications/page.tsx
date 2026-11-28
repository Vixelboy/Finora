"use client";
import Link from "next/link";
import { AlarmClock, AlertTriangle, BarChart3, Check, CheckCheck, PiggyBank, Receipt, Settings, Trash2 } from "lucide-react";
import { ok, refresh, sb } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { Empty, ListSkeleton, PageHead } from "@/components/ui";

const ICON: Record<string, any> = {
  bill_due: AlarmClock,
  bill_overdue: AlertTriangle,
  budget: Receipt,
  saving: PiggyBank,
  summary: BarChart3,
};

export default function NotificationsPage() {
  const { data, loading } = useData(
    async () =>
      ok(await sb().from("notifications").select("*").order("created_at", { ascending: false }).limit(100)) as any[],
    []
  );

  const read = async (id: string) => {
    await sb().from("notifications").update({ is_read: true }).eq("id", id);
    refresh();
  };

  const all = async () => {
    await sb().from("notifications").update({ is_read: true }).eq("is_read", false);
    refresh();
  };

  const del = async (id: string) => {
    await sb().from("notifications").delete().eq("id", id);
    refresh();
  };

  const unreadCount = data ? data.filter((n) => !n.is_read).length : 0;

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      {/* PAGE HEADER */}
      <PageHead title="Notifikasi" subtitle="Pemberitahuan tagihan, anggaran, dan saran">
        {unreadCount > 0 && (
          <button
            onClick={all}
            className="glass flex items-center gap-1.5 !rounded-full px-2.5 py-1 text-xs font-semibold text-brand"
          >
            <CheckCheck size={13} />
            <span>Tandai Semua Dibaca</span>
          </button>
        )}
        <Link
          href="/settings"
          className="glass flex items-center gap-1.5 !rounded-full px-2.5 py-1 text-xs font-semibold"
        >
          <Settings size={13} />
          <span>Preferensi</span>
        </Link>
      </PageHead>

      {/* NOTIFICATIONS LIST */}
      {loading ? (
        <ListSkeleton />
      ) : !data?.length ? (
        <Empty emoji="🔔" text="Belum ada notifikasi baru untukmu." />
      ) : (
        <div className="space-y-1.5 sm:space-y-2">
          {data.map((n) => {
            const I = ICON[n.type] ?? AlarmClock;
            const isOverdue = n.type === "bill_overdue";

            return (
              <div
                key={n.id}
                className={`glass flex items-start gap-2.5 p-2.5 rounded-xl sm:rounded-2xl transition ${
                  n.is_read
                    ? "opacity-65"
                    : "border-l-3 !border-l-brand ring-1 ring-brand/30 dark:bg-slate-900/90"
                }`}
              >
                <div
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                    isOverdue
                      ? "bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300"
                      : "bg-violet-100 text-brand dark:bg-white/10 dark:text-violet-300"
                  }`}
                >
                  <I size={15} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">{n.title}</p>
                  <p className="mt-0.5 text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
                  <p className="mt-1 text-[9px] text-slate-400">
                    {new Date(n.created_at).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  {!n.is_read && (
                    <button
                      aria-label="Tandai dibaca"
                      onClick={() => read(n.id)}
                      className="grid h-7 w-7 place-items-center rounded-full text-slate-500 hover:bg-violet-100 dark:hover:bg-white/10"
                    >
                      <Check size={14} />
                    </button>
                  )}
                  <button
                    aria-label="Hapus"
                    onClick={() => del(n.id)}
                    className="grid h-7 w-7 place-items-center rounded-full text-rose-500 hover:bg-rose-100 dark:hover:bg-white/10"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
