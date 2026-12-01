"use client";
import { useState } from "react";
import {
  LogOut,
  User,
  Palette,
  Bell,
  Tags,
  Shield,
  Database,
  Upload,
  Download,
  AlertTriangle,
  Camera,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { fetchAll, ok, refresh, sb, uid } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { downloadBlob } from "@/lib/export";
import { Field, Modal, Skeleton } from "@/components/ui";
import { CategoryManager } from "@/components/forms";
import ClayThemeCustomizer from "@/components/ClayThemeCustomizer";

const TABLES = [
  "expense_categories",
  "incomes",
  "bills",
  "expenses",
  "bill_payments",
  "budgets",
  "savings_reminders",
] as const;

const strip = ({ id, user_id, created_at, updated_at, ...r }: any) => r;

const Section = ({
  icon: Icon,
  title,
  children,
}: {
  icon?: any;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="glass space-y-3 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl">
    <div className="flex items-center gap-2 pb-1 border-b border-violet-100/60 dark:border-white/5">
      {Icon && <Icon size={15} className="text-brand" />}
      <h2 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h2>
    </div>
    {children}
  </section>
);

export default function SettingsPage() {
  const { data: p, loading } = useData(
    async () => (await sb().from("profiles").select("*").single()).data as any,
    []
  );
  const [cm, setCm] = useState<"income" | "expense" | null>(null);
  const [busy, setBusy] = useState(false);
  const [levels, setLevels] = useState<string | null>(null);

  if (loading || !p) return <Skeleton className="h-96 !rounded-3xl" />;

  const upd = async (patch: any, msg = "Tersimpan ✨") => {
    const { error } = await sb().from("profiles").update(patch).eq("id", p.id);
    if (error) toast.error(error.message);
    else {
      toast.success(msg);
      refresh();
    }
  };

  const logout = async () => {
    await sb().auth.signOut();
    location.href = "/login";
  };

  async function avatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type) || f.size > 2 * 1024 * 1024)
      return toast.error("Gunakan gambar PNG/JPG/WebP maks. 2MB");

    const path = `${await uid()}/avatar-${Date.now()}.${f.type.split("/")[1].replace("jpeg", "jpg")}`;
    const { error } = await sb().storage.from("avatars").upload(path, f, { upsert: true });
    if (error) return toast.error(error.message);

    await upd({ avatar_url: sb().storage.from("avatars").getPublicUrl(path).data.publicUrl }, "Foto profil diperbarui");
  }

  async function changePw(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const pw = String(new FormData(e.currentTarget).get("pw") ?? "");
    if (pw.length < 8) return toast.error("Password minimal 8 karakter");
    const { error } = await sb().auth.updateUser({ password: pw });
    if (error) toast.error(error.message);
    else {
      toast.success("Password diganti");
      e.currentTarget.reset();
    }
  }

  const saveLevels = () => {
    const arr = (levels ?? p.warn_levels.join(","))
      .split(",")
      .map((x: string) => Number(x.trim()))
      .filter((x: number) => Number.isInteger(x) && x >= 1 && x <= 200);
    const u = (Array.from(new Set(arr)) as number[]).sort((a: number, b: number) => a - b);
    if (!u.length) return toast.error("Isi angka persen, contoh: 70,90,100");
    upd({ warn_levels: u }, "Peringatan anggaran disimpan");
  };

  const togglePref = (k: string) =>
    upd({ notif_prefs: { ...p.notif_prefs, [k]: p.notif_prefs?.[k] === false } }, "Preferensi diperbarui");

  async function backup() {
    setBusy(true);
    try {
      const out: any = {
        app: "finora",
        version: 1,
        exported_at: new Date().toISOString(),
        profile: { full_name: p.full_name },
      };
      for (const t of TABLES) out[t] = await fetchAll((a: number, b: number) => sb().from(t).select("*").range(a, b));
      out.expenses = out.expenses.filter((e: any) => !e.bill_id);
      downloadBlob(
        JSON.stringify(out, null, 1),
        `finora-backup-${new Date().toISOString().slice(0, 10)}.json`,
        "application/json"
      );
      toast.success("Backup diunduh");
    } catch (e: any) {
      toast.error(e.message);
    }
    setBusy(false);
  }

  async function restore(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (
      !confirm(
        "Restore akan MENAMBAHKAN data dari file backup. Jika data yang sama sudah ada, akan terjadi duplikat. Lanjutkan?"
      )
    )
      return;
    setBusy(true);
    try {
      const b = JSON.parse(await f.text());
      if (b.app !== "finora") throw new Error("File bukan backup Finora");
      const user_id = await uid();
      const s = sb();

      const ins = async (table: string, rows: any[]) => {
        const ids: string[] = [];
        for (let i = 0; i < rows.length; i += 200) {
          const r = await s.from(table).insert(rows.slice(i, i + 200)).select("id");
          if (r.error) throw new Error(`${table}: ${r.error.message}`);
          ids.push(...r.data.map((x: any) => x.id));
        }
        return ids;
      };

      const catMap: Record<string, string> = {};
      const existing = ok(await s.from("expense_categories").select("id,kind,name"));
      const toAdd: any[] = [];
      (b.expense_categories ?? []).forEach((c: any) => {
        const ex = existing.find((x: any) => x.kind === c.kind && x.name === c.name);
        if (ex) catMap[c.id] = ex.id;
        else toAdd.push(c);
      });
      (await ins("expense_categories", toAdd.map((c) => ({ ...strip(c), user_id })))).forEach(
        (id, i) => (catMap[toAdd[i].id] = id)
      );

      const rc = (r: any) => ({
        ...strip(r),
        user_id,
        category_id: r.category_id ? catMap[r.category_id] ?? null : null,
      });

      await ins("incomes", (b.incomes ?? []).map(rc));
      await ins("expenses", (b.expenses ?? []).filter((x: any) => !x.bill_id).map(rc));

      const billMap: Record<string, string> = {};
      const bills = b.bills ?? [];
      (await ins("bills", bills.map((x: any) => ({ ...strip(x), user_id, paid_amount: 0, status: "unpaid" })))).forEach(
        (id, i) => (billMap[bills[i].id] = id)
      );

      await ins(
        "bill_payments",
        (b.bill_payments ?? [])
          .filter((x: any) => billMap[x.bill_id])
          .map((x: any) => ({ ...strip(x), user_id, bill_id: billMap[x.bill_id], expense_id: null }))
      );

      const bud = (b.budgets ?? []).filter((x: any) => catMap[x.category_id]);
      for (const x of bud) {
        await s
          .from("budgets")
          .upsert(
            { ...strip(x), user_id, category_id: catMap[x.category_id] },
            { onConflict: "user_id,category_id,month,year" }
          );
      }

      await ins("savings_reminders", (b.savings_reminders ?? []).map((x: any) => ({ ...strip(x), user_id })));
      toast.success("Restore selesai ✨");
      refresh();
    } catch (err: any) {
      toast.error(err.message || "Restore gagal");
    }
    setBusy(false);
  }

  async function wipe() {
    if (prompt('Ini menghapus SEMUA pemasukan, pengeluaran, dan tagihan. Ketik "HAPUS" untuk lanjut:') !== "HAPUS")
      return;
    const s = sb();
    for (const t of ["bills", "expenses", "incomes"]) {
      const { error } = await s.from(t).delete().not("id", "is", null);
      if (error) return toast.error(error.message);
    }
    toast.success("Semua transaksi dihapus");
    refresh();
  }

  async function delAccount() {
    if (prompt('Akun dan SEMUA datamu akan dihapus permanen. Ketik "HAPUS AKUN" untuk lanjut:') !== "HAPUS AKUN")
      return;
    const r = await fetch("/api/account/delete", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return toast.error(j.error ?? "Gagal menghapus akun");
    await sb().auth.signOut();
    location.href = "/login";
  }

  const pref = (k: string, l: string) => (
    <label
      key={k}
      className="flex items-center justify-between py-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
    >
      <span>{l}</span>
      <input
        type="checkbox"
        checked={p.notif_prefs?.[k] !== false}
        onChange={() => togglePref(k)}
        className="h-4 w-4 rounded accent-brand"
      />
    </label>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-2.5 sm:space-y-3.5">
      <div>
        <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">Pengaturan</h1>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">Kelola akun, preferensi, dan cadangan data</p>
      </div>

      {/* PROFIL */}
      <Section icon={User} title="Profil Pengguna">
        <div className="flex items-center gap-3">
          <div className="relative">
            {p.avatar_url ? (
              <img
                src={p.avatar_url}
                alt="Foto profil"
                className="h-12 w-12 rounded-full object-cover ring-2 ring-brand/30"
              />
            ) : (
              <div
                className="grid h-12 w-12 place-items-center rounded-full text-lg font-bold shadow-md border border-white/50"
                style={{
                  background: "var(--clay-theme-gradient)",
                  color: "var(--clay-hero-text, #ffffff)",
                }}
              >
                {(p.full_name || "?")[0].toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-1 -right-1 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-brand text-white shadow-sm hover:scale-105">
              <Camera size={10} />
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={avatar} className="hidden" />
            </label>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">{p.full_name || "Tanpa Nama"}</p>
            <p className="text-[10px] text-slate-400">Sentuh kamera untuk ganti foto</p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const n = String(new FormData(e.currentTarget).get("n") ?? "").trim();
            n ? upd({ full_name: n.slice(0, 80) }) : toast.error("Nama wajib diisi");
          }}
          className="flex gap-2 pt-1"
        >
          <input name="n" defaultValue={p.full_name ?? ""} className="input text-xs" placeholder="Nama Lengkap" />
          <button className="btn shrink-0 !py-1.5 !px-4 text-xs font-semibold">Simpan</button>
        </form>
      </Section>

      {/* TAMPILAN & TEMA WARNA 3D CLAY */}
      <Section icon={Palette} title="Tampilan & Tema Warna 3D Clay">
        <div className="flex items-center justify-between pb-3 border-b border-violet-100/60 dark:border-white/5">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Mode Gelap / Terang</p>
            <p className="text-[10px] text-slate-400">Pilih mode tampilan siang atau malam</p>
          </div>
          <button
            onClick={() => {
              const d = document.documentElement.classList.toggle("dark");
              localStorage.setItem("theme", d ? "dark" : "light");
              // Dispatch event agar tema gradasi clay segera menyesuaikan alpha background
              window.dispatchEvent(new Event("finora:theme-toggle"));
            }}
            className="rounded-full border border-violet-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition active:scale-95 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            Ganti Mode
          </button>
        </div>

        {/* 3D Clay & Multi-Color Customizer */}
        <div className="pt-1">
          <ClayThemeCustomizer />
        </div>
      </Section>

      {/* PERINGATAN ANGGARAN */}
      <Section icon={AlertTriangle} title="Peringatan Anggaran">
        <Field label="Batas peringatan (%), pisahkan koma (contoh: 70, 90, 100)">
          <div className="flex gap-2">
            <input
              value={levels ?? p.warn_levels.join(",")}
              onChange={(e) => setLevels(e.target.value)}
              className="input text-xs"
            />
            <button onClick={saveLevels} className="btn shrink-0 !py-1.5 !px-4 text-xs font-semibold">
              Simpan
            </button>
          </div>
        </Field>
      </Section>

      {/* NOTIFIKASI */}
      <Section icon={Bell} title="Preferensi Notifikasi">
        <div className="divide-y divide-violet-100/60 dark:divide-white/5">
          {pref("bills", "Tagihan jatuh tempo & terlambat")}
          {pref("budget", "Peringatan anggaran mendekati limit")}
          {pref("saving", "Jadwal pengingat menabung")}
          {pref("summary", "Ringkasan evaluasi bulanan")}
        </div>
        <button
          onClick={async () => {
            if (!("Notification" in window)) return toast.error("Browser tidak mendukung notifikasi");
            const res = await Notification.requestPermission();
            toast(`Status izin notifikasi: ${res}`);
          }}
          className="rounded-full border border-violet-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition active:scale-95 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
        >
          Izinkan Notifikasi Sistem Browser
        </button>
      </Section>

      {/* KATEGORI */}
      <Section icon={Tags} title="Kategori Kustom">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCm("income")}
            className="rounded-full border border-violet-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition active:scale-95 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            Kategori Pemasukan
          </button>
          <button
            onClick={() => setCm("expense")}
            className="rounded-full border border-violet-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition active:scale-95 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
          >
            Kategori Pengeluaran
          </button>
        </div>
      </Section>

      {/* KEAMANAN */}
      <Section icon={Shield} title="Keamanan Akun">
        <form onSubmit={changePw} className="flex gap-2">
          <input
            name="pw"
            type="password"
            placeholder="Password baru (min. 8 karakter)"
            className="input text-xs"
          />
          <button className="btn shrink-0 !py-1.5 !px-4 text-xs font-semibold">Ubah</button>
        </form>
        <div className="pt-1">
          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-bold text-rose-600 transition active:scale-95 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300"
          >
            <LogOut size={14} />
            <span>Keluar dari Akun</span>
          </button>
        </div>
      </Section>

      {/* CADANGAN & DATA */}
      <Section icon={Database} title="Cadangan Data (Backup & Restore)">
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Simpan seluruh transaksi ke dalam file JSON atau pulihkan data kapan saja.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={busy}
            onClick={backup}
            className="btn flex items-center gap-1.5 !py-1.5 !px-3.5 text-xs font-semibold"
          >
            <Download size={13} />
            <span>Ekspor / Unduh Cadangan</span>
          </button>
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-200 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition active:scale-95 hover:bg-violet-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
            <Upload size={13} />
            <span>Pulihkan dari File Backup</span>
            <input type="file" accept="application/json" onChange={restore} className="hidden" />
          </label>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 border-t border-rose-200/60 pt-2.5 dark:border-rose-950/40">
          <button
            onClick={wipe}
            className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700 hover:bg-rose-200 dark:bg-rose-950/50 dark:text-rose-300"
          >
            Kosongkan Semua Transaksi
          </button>
          <button
            onClick={delAccount}
            className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-700"
          >
            Hapus Akun Permanen
          </button>
        </div>
      </Section>

      {/* MODAL KATEGORI */}
      <Modal
        open={!!cm}
        onClose={() => setCm(null)}
        title={cm === "income" ? "Kategori Pemasukan" : "Kategori Pengeluaran"}
      >
        {cm && <CategoryManager kind={cm} />}
      </Modal>
    </div>
  );
}
