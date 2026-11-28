import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-brand-soft p-4 text-center dark:bg-brand-navy">
      <div className="glass max-w-sm space-y-4 p-6 sm:p-8 rounded-2xl">
        <div className="text-5xl font-black text-brand">404</div>
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Halaman yang kamu cari tidak tersedia atau sudah dipindahkan.
        </p>
        <Link
          href="/dashboard"
          className="btn inline-flex items-center justify-center !py-2.5 !px-5 text-xs font-bold"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
