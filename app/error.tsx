"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Finora error:", error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-brand-soft p-4 text-center dark:bg-brand-navy">
      <div className="glass max-w-sm space-y-4 p-6 sm:p-8 rounded-2xl">
        <div className="text-4xl">⚠️</div>
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          Terjadi Kendala
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Aplikasi mengalami sedikit gangguan teknis. Coba muat ulang halaman.
        </p>
        <button
          onClick={() => reset()}
          className="btn inline-flex items-center justify-center !py-2.5 !px-5 text-xs font-bold"
        >
          Coba Lagi
        </button>
      </div>
    </main>
  );
}
