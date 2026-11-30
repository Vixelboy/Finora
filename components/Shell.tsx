"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Moon, Sun, WifiOff } from "lucide-react";
import Nav from "./Nav";
import QuickAdd from "./QuickAdd";
import InstallPrompt from "./InstallPrompt";
import { ensureRecurring, isDemoMode, ok, sb } from "@/lib/db";
import { initDemoStore } from "@/lib/demo-data";
import { syncNotifications } from "@/lib/notify";
import { useData } from "@/lib/use-data";

export function ThemeToggle() {
  const toggle = () => {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
  };
  return (
    <button
      onClick={toggle}
      aria-label="Ganti tema"
      className="clay-btn-outline grid h-8 w-8 sm:h-9 sm:w-9 place-items-center !rounded-full text-slate-700 transition-all duration-100 active:scale-90 dark:text-slate-200"
    >
      <Sun size={15} className="hidden dark:block text-amber-300" />
      <Moon size={15} className="dark:hidden text-violet-600" />
    </button>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const [isOffline, setIsOffline] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  const { data: unread } = useData(
    async () => {
      const { count } = await sb()
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("is_read", false);
      return count ?? 0;
    },
    []
  );

  const { data: profile } = useData(
    async () => {
      const { data } = await sb().from("profiles").select("full_name,avatar_url").maybeSingle();
      return data;
    },
    []
  );

  useEffect(() => {
    const demo = isDemoMode();
    setIsDemo(demo);
    if (demo) {
      initDemoStore();
    }

    // Registrasi Service Worker PWA
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Deteksi status koneksi internet
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Sinkronisasi tagihan berulang & notifikasi
    (async () => {
      try {
        await ensureRecurring();
        const p = ok(await sb().from("profiles").select("notif_prefs,warn_levels").maybeSingle());
        await syncNotifications(p?.notif_prefs ?? {}, p?.warn_levels ?? undefined);
        window.dispatchEvent(new Event("finora:refresh"));
      } catch (e) {
        // Abaikan error background jika offline / demo
      }
    })();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const exitDemo = () => {
    document.cookie = "finora_demo=; path=/; max-age=0";
    localStorage.removeItem("finora_demo");
    location.href = "/login";
  };

  const firstName = profile?.full_name ? profile.full_name.split(" ")[0] : "Teman";

  return (
    <div className="min-h-screen text-slate-800 antialiased dark:text-slate-100 transition-colors">
      {/* OFFLINE STATUS BANNER */}
      {isOffline && (
        <div className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-500 py-1 px-3 text-[11px] font-semibold text-white shadow-sm">
          <WifiOff size={13} />
          <span>Mode Offline — Menampilkan data tersimpan.</span>
        </div>
      )}

      {/* NAVIGATION */}
      <Nav />

      {/* MAIN CONTAINER */}
      <div className="mx-auto max-w-5xl md:ml-64">
        {/* NATIVE APP BAR (TOP HEADER) */}
        <header className="sticky top-0 z-30 border-b border-white/60 bg-white/70 px-3.5 pt-safe pb-2 backdrop-blur-md dark:border-white/5 dark:bg-slate-900/60 sm:px-6 sm:py-3 shadow-sm">
          <div className="flex items-center justify-between">
            {/* Left: User greeting on mobile, or brand identity */}
            <div className="flex items-center gap-2">
              <Link href="/settings" prefetch={true} className="relative shrink-0">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name ?? "User"}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-brand/30 shadow-clay-sm"
                  />
                ) : (
                  <div
                    className="grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-white shadow-clay-sm border border-white/40"
                    style={{ background: "var(--clay-theme-gradient)" }}
                  >
                    {firstName[0].toUpperCase()}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-1.5 ring-white dark:ring-slate-900" />
              </Link>

              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-none">
                    Hai, <span className="font-semibold text-slate-800 dark:text-slate-200">{firstName}</span> 👋
                  </p>
                  {isDemo && (
                    <button
                      onClick={exitDemo}
                      className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[9px] font-bold text-amber-800 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-200"
                    >
                      Demo
                    </button>
                  )}
                </div>
                <p className="text-[10px] font-black tracking-tight text-brand mt-0.5" style={{ color: "var(--clay-primary)" }}>
                  FINORA CLAY
                </p>
              </div>
            </div>

            {/* Right: Theme & Notifications */}
            <div className="flex items-center gap-1.5">
              <ThemeToggle />

              <Link
                href="/notifications"
                prefetch={true}
                aria-label="Notifikasi"
                className="clay-btn-outline relative grid h-8 w-8 sm:h-9 sm:w-9 place-items-center !rounded-full text-slate-700 transition-transform duration-75 active:scale-90 dark:text-slate-200 cursor-pointer"
              >
                <Bell size={15} />
                {!!unread && (
                  <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-1.5 ring-white dark:ring-slate-900 shadow-sm">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="px-3 py-3 pb-24 sm:px-6 sm:py-5 sm:pb-14">{children}</main>
      </div>

      {/* QUICK ADD & PWA PROMPT */}
      <QuickAdd />
      <InstallPrompt />
    </div>
  );
}
