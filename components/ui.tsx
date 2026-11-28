"use client";
import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Star, Trash2, X } from "lucide-react";
import { MONTHS, rupiah } from "@/lib/format";

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  // Cegah scroll pada body saat sheet/modal terbuka di mobile
  useEffect(() => {
    if (open) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end sm:items-center sm:justify-center">
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal / Native Bottom Sheet */}
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 380 }}
            className="relative z-10 flex max-h-[85vh] w-full flex-col rounded-t-[28px] border-t border-white/80 bg-white/95 pb-[max(1.2rem,env(safe-area-inset-bottom))] shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95 sm:max-w-md sm:rounded-2xl sm:border sm:pb-5"
          >
            {/* Native Mobile Drag Handle Pill */}
            <div className="flex w-full justify-center pt-2.5 pb-1 sm:hidden">
              <div className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-1.5 pb-2">
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">{title}</h2>
              <button
                onClick={onClose}
                aria-label="Tutup"
                className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
              >
                <X size={15} />
              </button>
            </div>

            {/* Content with smooth scrolling */}
            <div className="flex-1 overflow-y-auto px-4 py-1.5 no-scrollbar">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export const Skeleton = ({ className = "h-14" }: { className?: string }) => (
  <div className={`animate-pulse rounded-xl bg-violet-200/50 dark:bg-white/10 ${className}`} />
);

export const ListSkeleton = () => (
  <div className="space-y-2">
    <Skeleton className="h-14" />
    <Skeleton className="h-14" />
    <Skeleton className="h-14" />
  </div>
);

export const Empty = ({ text, emoji = "🫧" }: { text: string; emoji?: string }) => (
  <div className="glass p-6 text-center sm:p-8">
    <div className="text-3xl sm:text-4xl">{emoji}</div>
    <p className="mt-2 text-xs font-medium opacity-70">{text}</p>
  </div>
);

export function Progress({ value, className = "" }: { value: number; className?: string }) {
  const pct = Math.min(100, Math.max(0, value));
  const color =
    value >= 100
      ? "bg-rose-500"
      : value >= 90
      ? "bg-orange-500"
      : value >= 70
      ? "bg-amber-400"
      : "bg-gradient-to-r from-brand to-brand-sky";
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-violet-100 dark:bg-white/10 ${className}`}>
      <motion.div
        className={`h-full rounded-full ${color}`}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1 text-xs sm:text-sm">
      <span className="font-medium opacity-75">{label}</span>
      {children}
    </label>
  );
}

export function Submit({ busy, children = "Simpan" }: { busy?: boolean; children?: React.ReactNode }) {
  return (
    <button className="btn w-full !py-2.5 sm:!py-3 text-xs sm:text-sm font-bold" disabled={busy}>
      {busy ? "Menyimpan..." : children}
    </button>
  );
}

export function PageHead({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-col gap-2 sm:mb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-lg font-bold tracking-tight sm:text-xl text-slate-800 dark:text-slate-100">{title}</h1>
        {subtitle && <p className="text-[11px] text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-1.5">{children}</div>}
    </div>
  );
}

export function MonthFilter({
  m,
  y,
  onChange,
}: {
  m: number;
  y: number;
  onChange: (m: number, y: number) => void;
}) {
  const yr = new Date().getFullYear();
  return (
    <div className="flex items-center gap-1">
      <select
        aria-label="Bulan"
        className="input !w-auto !py-1 !px-2 text-xs font-medium"
        value={m}
        onChange={(e) => onChange(Number(e.target.value), y)}
      >
        {MONTHS.map((n, i) => (
          <option key={n} value={i + 1}>
            {n}
          </option>
        ))}
      </select>
      <select
        aria-label="Tahun"
        className="input !w-auto !py-1 !px-2 text-xs font-medium"
        value={y}
        onChange={(e) => onChange(m, Number(e.target.value))}
      >
        {Array.from({ length: 8 }, (_, i) => yr + 1 - i).map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </div>
  );
}

export function TxRow({
  title,
  sub,
  amount,
  tone,
  mandatory,
  onEdit,
  onDelete,
  extra,
}: {
  title: string;
  sub: string;
  amount: number;
  tone: "in" | "out";
  mandatory?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div
      className={`glass flex items-center gap-2.5 p-2.5 transition active:scale-[0.99] sm:p-3 ${
        mandatory ? "border-l-3 !border-l-brand ring-1 ring-brand/30" : ""
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate text-xs sm:text-sm font-semibold">
          {mandatory && <Star size={12} className="shrink-0 fill-amber-400 text-amber-400" />}
          <span className="truncate">{title}</span>
        </p>
        <p className="truncate text-[10px] sm:text-xs text-slate-500 dark:text-slate-400">{sub}</p>
        {extra}
      </div>
      <div className="shrink-0 text-right">
        <p className={`text-xs sm:text-sm font-bold ${tone === "in" ? "text-emerald-500" : "text-rose-500"}`}>
          {tone === "in" ? "+" : "-"}
          {rupiah(amount)}
        </p>
      </div>
      {(onEdit || onDelete) && (
        <div className="flex shrink-0 items-center gap-0.5 ml-1">
          {onEdit && (
            <button
              aria-label="Edit"
              onClick={onEdit}
              className="grid h-7 w-7 place-items-center rounded-full hover:bg-violet-100 dark:hover:bg-white/10"
            >
              <Pencil size={13} />
            </button>
          )}
          {onDelete && (
            <button
              aria-label="Hapus"
              onClick={onDelete}
              className="grid h-7 w-7 place-items-center rounded-full text-rose-500 hover:bg-rose-100 dark:hover:bg-white/10"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
