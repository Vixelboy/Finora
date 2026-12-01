"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Moon, Sun, WifiOff } from "lucide-react";
import Nav from "./Nav";
import QuickAdd from "./QuickAdd";
import InstallPrompt from "./InstallPrompt";
import { ensureRecurring, ok, sb } from "@/lib/db";
import { applyClayTheme, getSavedClayTheme } from "@/lib/clay-theme";
import { syncNotifications } from "@/lib/notify";
import { useData } from "@/lib/use-data";

export function ThemeToggle() {
  const toggle = () => {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    applyClayTheme(getSavedClayTheme());
  };
  return (
    <button
      onClick={toggle}
      aria-label="Ganti tema"
      className="clay-btn-outline grid h-8 w-8 sm:h-9 sm:w-9 place-items-center !rounded-full text-slate-700 transition-all duration-100 active:scale-90 dark:text-slate-200 cursor-pointer"
    >
      <Sun size={15} className="hidden dark:block text-amber-300" />
      <Moon size={15} className="dark:hidden text-violet-600" />
    </button>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const [isOffline, setIsOffline] = useState(false);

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
    // Sync clay theme variables on mount across all pages
    applyClayTheme(getSavedClayTheme());

    // Set offline state accurately on mount
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsOffline(true);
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

    // Jaga sesi tetap aktif saat PWA dibuka kembali dari background & deteksi sign-out
    const client = sb();
    const { data: authSub } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        location.href = "/login";
      } else if (event === "TOKEN_REFRESHED") {
        window.dispatchEvent(new Event("finora:refresh"));
      }
    });
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        client.auth.getSession().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Sinkronisasi tagihan berulang & notifikasi
    (async () => {
      try {
        await ensureRecurring();
        const p = ok(await sb().from("profiles").select("notif_prefs,warn_levels").maybeSingle());
        await syncNotifications(p?.notif_prefs ?? {}, p?.warn_levels ?? undefined);
        window.dispatchEvent(new Event("finora:refresh"));
      } catch {
        // Abaikan error background jika offline
      }
    })();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
      authSub.subscription.unsubscribe();
    };
  }, []);

  const firstName = profile?.full_name ? profile.full_name.split(" ")[0] : "Teman";

  return (
    <div className="min-h-screen overflow-x-hidden text-slate-800 antialiased dark:text-slate-100 transition-colors">
      {/* OFFLINE STATUS BANNER */}
      {isOffline && (
        <div className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-amber-500 pt-safe pb-1 px-3 text-[11px] font-semibold text-white shadow-sm">
          <WifiOff size={13} />
          <span>Mode Offline — Koneksi internet terputus.</span>
        </div>
      )}

      {/* NAVIGATION */}
      <Nav />

      {/* MAIN CONTAINER */}
      <div className="mx-auto max-w-5xl md:ml-64">
        {/* NATIVE APP BAR (TOP HEADER) */}
        <header className="sticky top-0 z-30 border-b border-white/60 bg-white/75 px-3.5 pt-safe pb-2 backdrop-blur-md dark:border-white/5 dark:bg-slate-900/70 sm:px-6 sm:py-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            {/* Left: User greeting & avatar */}
            <div className="flex items-center gap-2 min-w-0">
              <Link href="/settings" prefetch={true} className="relative shrink-0">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name ?? "User"}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-brand/30 shadow-clay-sm"
                  />
                ) : (
                  <div
                    className="grid h-8 w-8 place-items-center rounded-full text-xs font-bold shadow-clay-sm border border-white/40"
                    style={{
                      background: "var(--clay-theme-gradient)",
                      color: "var(--clay-hero-text, #ffffff)",
                    }}
                  >
                    {firstName[0].toUpperCase()}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-[1.5px] ring-white dark:ring-slate-900" />
              </Link>

              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 leading-none truncate">
                  Hai, <span className="font-semibold text-slate-800 dark:text-slate-200">{firstName}</span> 👋
                </p>
                <p className="text-[10px] font-black tracking-tight mt-0.5" style={{ color: "var(--clay-primary)" }}>
                  FINORA CLAY
                </p>
              </div>
            </div>

            {/* Right: Theme & Notifications */}
            <div className="flex items-center gap-1.5 shrink-0">
              <ThemeToggle />

              <Link
                href="/notifications"
                prefetch={true}
                aria-label="Notifikasi"
                className="clay-btn-outline relative grid h-8 w-8 sm:h-9 sm:w-9 place-items-center !rounded-full text-slate-700 transition-transform duration-75 active:scale-90 dark:text-slate-200 cursor-pointer"
              >
                <Bell size={15} />
                {!!unread && (
                  <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-[1.5px] ring-white dark:ring-slate-900 shadow-sm">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="px-3 py-3 pb-28 sm:px-6 sm:py-5 sm:pb-14">{children}</main>
      </div>

      {/* QUICK ADD & PWA PROMPT */}
      <QuickAdd />
      <InstallPrompt />
    </div>
  );
}
