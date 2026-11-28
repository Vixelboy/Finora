"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Moon, Sun, WifiOff } from "lucide-react";
import Nav from "./Nav";
import QuickAdd from "./QuickAdd";
import InstallPrompt from "./InstallPrompt";
import { ensureRecurring, ok, sb } from "@/lib/db";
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
      className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-violet-100/80 bg-white/70 text-slate-700 transition-all duration-100 active:scale-90 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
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
    setIsDemo(
      document.cookie.includes("finora_demo=true") || localStorage.getItem("finora_demo") === "true"
    );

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
    <div className="min-h-screen bg-brand-soft text-slate-800 antialiased dark:bg-brand-navy dark:text-slate-100">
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
        <header className="sticky top-0 z-30 border-b border-violet-100/60 bg-white/80 px-3.5 pt-safe pb-2 backdrop-blur-md dark:border-white/5 dark:bg-brand-navy/80 sm:px-6 sm:py-3">
          <div className="flex items-center justify-between">
            {/* Left: User greeting on mobile, or brand identity */}
            <div className="flex items-center gap-2">
              <Link href="/settings" className="relative shrink-0">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name ?? "User"}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-brand/30"
                  />
                ) : (
                  <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-tr from-brand to-indigo-500 text-xs font-bold text-white shadow-sm">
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
                <p className="text-[10px] font-bold tracking-tight text-brand mt-0.5">FINORA APP</p>
              </div>
            </div>

            {/* Right: Theme & Notifications */}
            <div className="flex items-center gap-1.5">
              <ThemeToggle />

              <Link
                href="/notifications"
                aria-label="Notifikasi"
                className="relative grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-violet-100/80 bg-white/70 text-slate-700 transition-all duration-100 active:scale-90 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              >
                <Bell size={15} />
                {!!unread && (
                  <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-1.5 ring-white dark:ring-slate-900">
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
