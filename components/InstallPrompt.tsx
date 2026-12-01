"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Share, PlusSquare, X, Sparkles } from "lucide-react";

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true); // default true to avoid flash
  const [showPrompt, setShowPrompt] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    // Cek apakah sudah berjalan dalam mode standalone (PWA terinstall)
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;

    setIsStandalone(standalone);
    if (standalone) return;

    // Cek apakah user sudah menutup prompt dalam 5 hari terakhir
    const dismissedAt = localStorage.getItem("finora_pwa_dismissed");
    if (dismissedAt && Date.now() - Number(dismissedAt) < 5 * 24 * 60 * 60 * 1000) {
      return;
    }

    // Deteksi iOS Safari
    const ua = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(ua);
    const isSafari = ua.includes("safari") && !ua.includes("crios") && !ua.includes("fxios");

    if (isAppleDevice && isSafari) {
      setIsIOS(true);
      // Munculkan setelah 3 detik pemakaian
      const timer = setTimeout(() => setShowPrompt(true), 3000);
      return () => clearTimeout(timer);
    }

    // Tangkap beforeinstallprompt untuk Android / Chrome
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }

    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const dismiss = () => {
    setShowPrompt(false);
    setShowIOSGuide(false);
    localStorage.setItem("finora_pwa_dismissed", String(Date.now()));
  };

  if (isStandalone || !showPrompt) return null;

  return (
    <>
      <AnimatePresence>
        {showPrompt && !showIOSGuide && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-md sm:bottom-6"
          >
            <div
              className="clay-hero flex items-center justify-between gap-3 p-3.5 shadow-xl"
              style={{
                background: "var(--clay-theme-gradient)",
                color: "var(--clay-hero-text, #ffffff)",
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/25 backdrop-blur-md border border-white/40">
                  <Sparkles size={20} className="text-amber-300 drop-shadow-sm" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold leading-tight">Pasang Aplikasi Finora</p>
                  <p className="truncate text-[11px] opacity-90">
                    Buka lebih cepat &amp; rasakan pengalaman native
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={handleInstallClick}
                  className="clay-btn-outline !bg-white !text-slate-800 !rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-sm transition active:scale-95 hover:!bg-slate-50"
                >
                  {isIOS ? "Panduan" : "Pasang"}
                </button>
                <button
                  onClick={dismiss}
                  aria-label="Tutup"
                  className="grid h-7 w-7 place-items-center rounded-full bg-white/85 text-slate-700 transition hover:bg-white shadow-sm"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Petunjuk iOS Safari */}
      <AnimatePresence>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowIOSGuide(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 300 }}
              className="relative z-10 w-full rounded-t-[32px] sm:rounded-3xl bg-white p-6 dark:bg-slate-900 max-w-md shadow-2xl"
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                  Pasang di iPhone / iPad
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 py-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-3 rounded-2xl bg-violet-50 p-3.5 dark:bg-white/5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                    1
                  </span>
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">Tekan tombol Bagikan (Share)</p>
                    <p className="mt-0.5 text-xs opacity-75">
                      Cari ikon bagikan <Share size={14} className="inline text-brand" /> di bilah bawah browser Safari Anda.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl bg-violet-50 p-3.5 dark:bg-white/5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                    2
                  </span>
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">Pilih &apos;Tambah ke Layar Utama&apos;</p>
                    <p className="mt-0.5 text-xs opacity-75">
                      Gulir ke bawah dan ketuk opsi <PlusSquare size={14} className="inline text-brand" /> <b>Tambah ke Layar Utama</b> (Add to Home Screen).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl bg-violet-50 p-3.5 dark:bg-white/5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                    3
                  </span>
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">Selesai!</p>
                    <p className="mt-0.5 text-xs opacity-75">
                      Finora akan muncul seperti aplikasi native di homescreen Anda tanpa address bar browser.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={dismiss}
                className="btn mt-4 w-full !py-3"
              >
                Saya Mengerti
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
