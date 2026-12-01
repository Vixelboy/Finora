"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  ArrowDownCircle,
  ArrowUpCircle,
  Receipt,
  Target,
  Coins,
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
  { href: "/savings", label: "Tabungan", icon: Coins, desc: "Target impian & pengingat nabung" },
  { href: "/calendar", label: "Kalender", icon: CalendarDays, desc: "Jadwal transaksi bulanan" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, desc: "Laporan grafis & ekspor PDF/CSV" },
  { href: "/settings", label: "Pengaturan", icon: Settings, desc: "Profil, tema, backup data" },
];

export default function Nav() {
  const router = useRouter();
  const path = usePathname();
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Sync optimistic path when real pathname changes
  useEffect(() => {
    setPendingPath(null);
  }, [path]);

  // Aggressive route prefetching on mount for instantaneous page switching
  useEffect(() => {
    allNavItems.forEach((item) => {
      try {
        router.prefetch(item.href);
      } catch {}
    });
  }, [router]);

  const triggerQuickAdd = () => {
    if (typeof window !== "undefined") {
      try {
        if ("vibrate" in navigator) navigator.vibrate(10);
      } catch {}
      window.dispatchEvent(new CustomEvent("finora:open-quick-add"));
    }
  };

  const currentPath = pendingPath ?? path;

  const isMenuSectionActive = [
    "/budget",
    "/savings",
    "/calendar",
    "/analytics",
    "/income",
    "/settings",
    "/notifications",
  ].some((p) => currentPath.startsWith(p));

  return (
    <>
      {/* DESKTOP SIDEBAR */}
      <aside className="clay-card fixed inset-y-3 left-3 hidden w-60 flex-col justify-between p-4 shadow-lg md:flex z-30">
        <div>
          <div className="mb-5 flex items-center gap-2 px-2 py-1">
            <div
              className="clay-icon-primary grid h-9 w-9 place-items-center rounded-2xl text-white shadow-clay-sm"
              style={{ background: "var(--clay-theme-gradient)" }}
            >
              <Sparkles size={18} />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight" style={{ color: "var(--clay-primary)" }}>
                FINORA
              </span>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">3D Clay Finance</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {allNavItems.map(({ href, label, icon: I }) => {
              const active = currentPath === href || (href !== "/dashboard" && currentPath.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={true}
                  onClick={() => {
                    if (path !== href) {
                      setPendingPath(href);
                    }
                  }}
                  style={active ? { background: "var(--clay-theme-gradient)" } : undefined}
                  className={`group relative flex items-center gap-3 rounded-2xl px-3 py-2 text-xs sm:text-sm font-bold transition-all duration-75 active:scale-[0.96] cursor-pointer overflow-hidden ${
                    active
                      ? "clay-btn !justify-start shadow-clay-sm !border-white/60"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10"
                  }`}
                >
                  <div
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-xl transition-transform duration-75 ${
                      active
                        ? "bg-white/25 shadow-sm border border-white/40"
                        : "bg-slate-200/60 text-slate-600 group-hover:scale-105 dark:bg-white/10 dark:text-slate-300"
                    }`}
                  >
                    <I
                      size={16}
                      className={active ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]" : ""}
                      style={!active ? { color: "var(--clay-primary)" } : undefined}
                    />
                  </div>
                  <span
                    className="truncate font-black tracking-tight"
                    style={
                      active
                        ? {
                            color: "#ffffff",
                            textShadow:
                              "0 1px 3px rgba(15, 23, 42, 0.9), 0 0 2px rgba(15, 23, 42, 0.95), 0 0 10px rgba(15, 23, 42, 0.5)",
                          }
                        : undefined
                    }
                  >
                    {label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-xl border border-white/60 bg-white/40 p-2.5 text-xs dark:border-white/5 dark:bg-white/5 backdrop-blur-sm">
          <p className="font-bold text-slate-700 dark:text-slate-200">Finora 3D Clay</p>
          <p className="text-[10px] opacity-60">Gen Z Finance Companion</p>
        </div>
      </aside>

      {/* MOBILE NATIVE BOTTOM DOCK (COMPACT & 3D CLAY) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 block md:hidden">
        <div className="mx-2 mb-1.5 rounded-2xl clay-card px-2 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] shadow-xl backdrop-blur-lg">
          <div className="flex items-center justify-around">
            {/* 1. Beranda */}
            <Link
              href="/dashboard"
              prefetch={true}
              onClick={() => { if (path !== "/dashboard") setPendingPath("/dashboard"); }}
              aria-label="Beranda"
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition-all duration-75 active:scale-90 ${
                currentPath === "/dashboard"
                  ? "text-brand"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Home
                size={19}
                className={currentPath === "/dashboard" ? "stroke-[2.5]" : "stroke-[1.8]"}
                style={currentPath === "/dashboard" ? { color: "var(--clay-primary)" } : undefined}
              />
              <span
                className={`text-[9.5px] ${currentPath === "/dashboard" ? "font-bold" : "font-medium"}`}
                style={currentPath === "/dashboard" ? { color: "var(--clay-primary)" } : undefined}
              >
                Beranda
              </span>
            </Link>

            {/* 2. Transaksi */}
            <Link
              href="/expenses"
              prefetch={true}
              onClick={() => { if (path !== "/expenses") setPendingPath("/expenses"); }}
              aria-label="Transaksi"
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition-all duration-75 active:scale-90 ${
                currentPath.startsWith("/expenses") || currentPath.startsWith("/income")
                  ? "text-brand"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <ArrowLeftRight
                size={19}
                className={currentPath.startsWith("/expenses") || currentPath.startsWith("/income") ? "stroke-[2.5]" : "stroke-[1.8]"}
                style={currentPath.startsWith("/expenses") || currentPath.startsWith("/income") ? { color: "var(--clay-primary)" } : undefined}
              />
              <span
                className={`text-[9.5px] ${
                  currentPath.startsWith("/expenses") || currentPath.startsWith("/income") ? "font-bold" : "font-medium"
                }`}
                style={currentPath.startsWith("/expenses") || currentPath.startsWith("/income") ? { color: "var(--clay-primary)" } : undefined}
              >
                Transaksi
              </span>
            </Link>

            {/* 3. Center Elevated Action Button (Quick Add) */}
            <button
              type="button"
              onClick={triggerQuickAdd}
              aria-label="Tambah Transaksi Cepat"
              style={{
                background: "var(--clay-theme-gradient)",
                color: "var(--clay-hero-text, #ffffff)",
              }}
              className="-mt-3.5 flex h-12 w-12 items-center justify-center rounded-full clay-btn shadow-clay-sm ring-[3px] ring-white transition-all duration-75 active:scale-90 cursor-pointer dark:ring-slate-900"
            >
              <Plus size={22} className="stroke-[2.5]" />
            </button>

            {/* 4. Tagihan */}
            <Link
              href="/bills"
              prefetch={true}
              onClick={() => { if (path !== "/bills") setPendingPath("/bills"); }}
              aria-label="Tagihan"
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2 py-1 transition-all duration-75 active:scale-90 ${
                currentPath.startsWith("/bills")
                  ? "text-brand"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Receipt
                size={19}
                className={currentPath.startsWith("/bills") ? "stroke-[2.5]" : "stroke-[1.8]"}
                style={currentPath.startsWith("/bills") ? { color: "var(--clay-primary)" } : undefined}
              />
              <span
                className={`text-[9.5px] ${currentPath.startsWith("/bills") ? "font-bold" : "font-medium"}`}
                style={currentPath.startsWith("/bills") ? { color: "var(--clay-primary)" } : undefined}
              >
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
                style={
                  isMenuSectionActive && !path.startsWith("/expenses") && !path.startsWith("/income")
                    ? { color: "var(--clay-primary)" }
                    : undefined
                }
              />
              <span
                className={`text-[9.5px] ${
                  isMenuSectionActive && !path.startsWith("/expenses") && !path.startsWith("/income")
                    ? "font-bold"
                    : "font-medium"
                }`}
                style={
                  isMenuSectionActive && !path.startsWith("/expenses") && !path.startsWith("/income")
                    ? { color: "var(--clay-primary)" }
                    : undefined
                }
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
                  const active = currentPath === href || (href !== "/dashboard" && currentPath.startsWith(href));
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => {
                        if (path !== href) setPendingPath(href);
                        setMenuOpen(false);
                      }}
                      className={`clay-card flex flex-col justify-between p-2.5 transition active:scale-[0.97] ${
                        active
                          ? "!border-brand ring-2 ring-brand/30"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`grid h-7 w-7 place-items-center rounded-lg shadow-clay-sm ${
                            active
                              ? "clay-icon-primary text-white"
                              : "bg-slate-100 text-brand dark:bg-white/10"
                          }`}
                          style={active ? { background: "var(--clay-theme-gradient)" } : undefined}
                        >
                          <I size={15} style={!active ? { color: "var(--clay-primary)" } : undefined} />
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
                  onClick={() => {
                    if (path !== "/notifications") setPendingPath("/notifications");
                    setMenuOpen(false);
                  }}
                  className={`clay-card flex flex-col justify-between p-2.5 transition active:scale-[0.97] ${
                    currentPath.startsWith("/notifications")
                      ? "!border-brand ring-2 ring-brand/30"
                      : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 text-brand dark:bg-white/10">
                      <Bell size={15} style={{ color: "var(--clay-primary)" }} />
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
