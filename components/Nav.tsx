"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  ArrowDownCircle,
  ArrowUpCircle,
  Receipt,
  Target,
  PiggyBank,
  CalendarDays,
  BarChart3,
  Settings,
  Plus,
  LayoutGrid,
  X,
  Bell,
  ArrowLeftRight,
  Sparkles,
} from "lucide-react";

export const allNavItems = [
  { href: "/dashboard", label: "Beranda", icon: Home, desc: "Ringkasan & arus kas" },
  { href: "/expenses", label: "Pengeluaran", icon: ArrowUpCircle, desc: "Catatan belanja & pos harian" },
  { href: "/income", label: "Pemasukan", icon: ArrowDownCircle, desc: "Gaji, bonus & pendapatan" },
  { href: "/bills", label: "Tagihan", icon: Receipt, desc: "Pengingat jatuh tempo & cicilan" },
  { href: "/budget", label: "Anggaran", icon: Target, desc: "Batas limit belanja per kategori" },
  { href: "/savings", label: "Tabungan", icon: PiggyBank, desc: "Target impian & pengingat nabung" },
  { href: "/calendar", label: "Kalender", icon: CalendarDays, desc: "Jadwal transaksi bulanan" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, desc: "Laporan grafis & ekspor PDF/CSV" },
  { href: "/settings", label: "Pengaturan", icon: Settings, desc: "Profil, tema, backup data" },
];

export default function Nav() {
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const triggerQuickAdd = () => {
    if (typeof window !== "undefined") {
      try {
        if ("vibrate" in navigator) navigator.vibrate(10);
      } catch {}
      window.dispatchEvent(new CustomEvent("finora:open-quick-add"));
    }
  };

  const isMenuSectionActive = [
    "/budget",
    "/savings",
    "/calendar",
    "/analytics",
    "/income",
    "/settings",
    "/notifications",
  ].some((p) => path.startsWith(p));

  return (
    <>
      {/* DESKTOP SIDEBAR */}
      <aside className="glass fixed inset-y-3 left-3 hidden w-60 flex-col justify-between p-4 shadow-lg md:flex z-30">
        <div>
          <div className="mb-5 flex items-center gap-2 px-2 py-1">
            <div className="grid h-9 w-9 place-items-center rounded-2xl bg-gradient-to-tr from-brand to-indigo-400 text-white shadow-sm">
              <Sparkles size={18} />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-brand">FINORA</span>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Personal Finance</p>
            </div>
          </div>

          <nav className="space-y-1">
            {allNavItems.map(({ href, label, icon: I }) => {
              const active = path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition active:scale-[0.98] ${
                    active
                      ? "bg-gradient-to-r from-brand to-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-violet-50 dark:text-slate-300 dark:hover:bg-white/5"
                  }`}
                >
                  <I size={17} className={active ? "text-white" : "text-brand"} />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-xl border border-violet-100/60 bg-violet-50/50 p-2.5 text-xs dark:border-white/5 dark:bg-white/5">
          <p className="font-semibold text-slate-700 dark:text-slate-200">Finora App</p>
          <p className="text-[10px] opacity-60">Gen Z Finance Companion</p>
        </div>
      </aside>

      {/* MOBILE NATIVE BOTTOM DOCK (COMPACT & RESPONSIVE) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 block md:hidden">
        <div className="mx-2 mb-1.5 rounded-2xl border border-white/80 bg-white/95 px-2 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur-lg dark:border-white/10 dark:bg-slate-900/95">
          <div className="flex items-center justify-around">
            {/* 1. Beranda */}
            <Link
              href="/dashboard"
              aria-label="Beranda"
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition-all duration-75 active:scale-90 ${
                path === "/dashboard"
                  ? "text-brand"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Home size={19} className={path === "/dashboard" ? "stroke-[2.5]" : "stroke-[1.8]"} />
              <span className={`text-[9.5px] ${path === "/dashboard" ? "font-bold" : "font-medium"}`}>
                Beranda
              </span>
            </Link>

            {/* 2. Transaksi */}
            <Link
              href="/expenses"
              aria-label="Transaksi"
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition-all duration-75 active:scale-90 ${
                path.startsWith("/expenses") || path.startsWith("/income")
                  ? "text-brand"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <ArrowLeftRight
                size={19}
                className={path.startsWith("/expenses") || path.startsWith("/income") ? "stroke-[2.5]" : "stroke-[1.8]"}
              />
              <span
                className={`text-[9.5px] ${
                  path.startsWith("/expenses") || path.startsWith("/income") ? "font-bold" : "font-medium"
                }`}
              >
                Transaksi
              </span>
            </Link>

            {/* 3. Center Elevated Action Button (Quick Add) */}
            <button
              onClick={triggerQuickAdd}
              aria-label="Tambah Transaksi Cepat"
              className="-mt-3.5 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-brand via-violet-600 to-indigo-500 text-white shadow-md shadow-violet-500/30 ring-3 ring-white transition-all duration-75 active:scale-90 dark:ring-slate-900"
            >
              <Plus size={22} className="stroke-[2.5]" />
            </button>

            {/* 4. Tagihan */}
            <Link
              href="/bills"
              aria-label="Tagihan"
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition-all duration-75 active:scale-90 ${
                path.startsWith("/bills")
                  ? "text-brand"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Receipt size={19} className={path.startsWith("/bills") ? "stroke-[2.5]" : "stroke-[1.8]"} />
              <span className={`text-[9.5px] ${path.startsWith("/bills") ? "font-bold" : "font-medium"}`}>
                Tagihan
              </span>
            </Link>

            {/* 5. Menu Lainnya */}
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Menu Lengkap"
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition-all duration-75 active:scale-90 ${
                isMenuSectionActive && !path.startsWith("/expenses") && !path.startsWith("/income")
                  ? "text-brand"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <LayoutGrid
                size={19}
                className={
                  isMenuSectionActive && !path.startsWith("/expenses") && !path.startsWith("/income")
                    ? "stroke-[2.5]"
                    : "stroke-[1.8]"
                }
              />
              <span
                className={`text-[9.5px] ${
                  isMenuSectionActive && !path.startsWith("/expenses") && !path.startsWith("/income")
                    ? "font-bold"
                    : "font-medium"
                }`}
              >
                Menu
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE "MENU LENGKAP" BOTTOM SHEET */}
      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 360 }}
              className="relative z-10 max-h-[82vh] w-full rounded-t-[28px] border-t border-white/80 bg-white/95 px-4 pt-2.5 pb-[max(1.2rem,env(safe-area-inset-bottom))] shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95"
            >
              {/* Drag Handle */}
              <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />

              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Semua Fitur Finora</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Pilih modul finansial yang kamu butuhkan</p>
                </div>
                <button
                  onClick={() => setMenuOpen(false)}
                  className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Grid Menu Cards */}
              <div className="grid grid-cols-2 gap-2 overflow-y-auto max-h-[58vh] no-scrollbar py-1">
                {allNavItems.map(({ href, label, icon: I, desc }) => {
                  const active = path.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenuOpen(false)}
                      className={`flex flex-col justify-between rounded-xl border p-2.5 transition active:scale-[0.97] ${
                        active
                          ? "border-brand/40 bg-violet-50/90 dark:border-brand/50 dark:bg-violet-950/40"
                          : "border-violet-100/70 bg-white/70 hover:bg-violet-50/50 dark:border-white/5 dark:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`grid h-7 w-7 place-items-center rounded-lg ${
                            active
                              ? "bg-brand text-white shadow-sm"
                              : "bg-violet-100 text-brand dark:bg-white/10 dark:text-violet-300"
                          }`}
                        >
                          <I size={15} />
                        </div>
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{label}</span>
                      </div>
                      <p className="mt-1.5 text-[10px] leading-tight text-slate-500 dark:text-slate-400">{desc}</p>
                    </Link>
                  );
                })}

                {/* Shortcut Notifikasi */}
                <Link
                  href="/notifications"
                  onClick={() => setMenuOpen(false)}
                  className={`flex flex-col justify-between rounded-xl border p-2.5 transition active:scale-[0.97] ${
                    path.startsWith("/notifications")
                      ? "border-brand/40 bg-violet-50/90 dark:border-brand/50 dark:bg-violet-950/40"
                      : "border-violet-100/70 bg-white/70 hover:bg-violet-50/50 dark:border-white/5 dark:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="grid h-7 w-7 place-items-center rounded-lg bg-violet-100 text-brand dark:bg-white/10 dark:text-violet-300">
                      <Bell size={15} />
                    </div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Notifikasi</span>
                  </div>
                  <p className="mt-1.5 text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                    Peringatan & jatuh tempo
                  </p>
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
