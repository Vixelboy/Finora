"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { z } from "zod";
import { Sparkles, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { initDemoStore } from "@/lib/demo-data";

const schema = z.object({
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

type Mode = "login" | "register" | "forgot" | "reset";

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const sb = createClient();
    setLoading(true);

    try {
      if (mode === "forgot") {
        const em = z.string().email("Email tidak valid").safeParse(f.get("email"));
        if (!em.success) return toast.error(em.error.issues[0].message);
        const { error } = await sb.auth.resetPasswordForEmail(em.data, {
          redirectTo: `${location.origin}/auth/callback?next=/reset-password`,
        });
        return error ? toast.error(error.message) : toast.success("Tautan reset dikirim ke emailmu 📩");
      }
      if (mode === "reset") {
        const pw = schema.shape.password.safeParse(f.get("password"));
        if (!pw.success) return toast.error(pw.error.issues[0].message);
        const { error } = await sb.auth.updateUser({ password: pw.data });
        if (error) return toast.error(error.message);
        toast.success("Password diperbarui");
        router.push("/dashboard");
        return;
      }

      const p = schema.safeParse({ email: f.get("email"), password: f.get("password") });
      if (!p.success) return toast.error(p.error.issues[0].message);

      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword(p.data);
        if (error) {
          // Beri petunjuk ramah jika Supabase belum disetup
          if (
            error.message.includes("Failed to fetch") ||
            error.message.includes("Invalid API key") ||
            error.message.includes("network")
          ) {
            toast.error("Database Supabase belum terhubung. Gunakan tombol 'Mode Demo' di bawah.");
            return;
          }
          return toast.error(error.message);
        }
        router.push("/dashboard");
        router.refresh();
      } else {
        const { data, error } = await sb.auth.signUp({
          ...p.data,
          options: {
            data: { full_name: String(f.get("name") ?? "").trim() },
            emailRedirectTo: `${location.origin}/auth/callback?next=/dashboard`,
          },
        });
        if (error) {
          if (error.message.includes("Failed to fetch")) {
            toast.error("Database Supabase belum terhubung. Gunakan tombol 'Mode Demo' di bawah.");
            return;
          }
          return toast.error(error.message);
        }
        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          toast.success("Cek emailmu untuk konfirmasi akun ✨");
        }
      }
    } finally {
      setLoading(false);
    }
  }

  const enterDemoMode = () => {
    initDemoStore();
    document.cookie = "finora_demo=true; path=/; max-age=604800";
    localStorage.setItem("finora_demo", "true");
    toast.success("Masuk dalam Mode Demo Finora! ✨");
    router.push("/dashboard");
    router.refresh();
  };

  const titles = {
    login: "Selamat datang kembali 👋",
    register: "Mulai atur uangmu dengan santai ✨",
    forgot: "Lupa password? Tenang 💜",
    reset: "Buat password baru",
  };

  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-200 via-brand-soft to-sky-100 p-3 sm:p-4 dark:from-violet-950 dark:via-brand-navy dark:to-brand-navy">
      <div className="w-full max-w-sm space-y-3">
        <form onSubmit={submit} className="glass w-full space-y-3 p-4 sm:p-6 rounded-2xl">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-tr from-brand to-indigo-500 text-white shadow-md shadow-violet-500/30">
              <Sparkles size={18} />
            </div>
            <div>
              <h1 className="text-xl font-black text-brand tracking-tight">FINORA</h1>
              <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Gen Z Finance</p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">{titles[mode]}</p>

          {mode === "register" && <input name="name" required placeholder="Nama Lengkap" className="input text-xs" />}
          {mode !== "reset" && <input name="email" type="email" required placeholder="Email" className="input text-xs" />}
          {mode !== "forgot" && (
            <input
              name="password"
              type="password"
              required
              placeholder={mode === "reset" ? "Password baru (min. 8 karakter)" : "Password (min. 8 karakter)"}
              className="input text-xs"
            />
          )}

          <button className="btn w-full !py-2.5 text-xs sm:text-sm" disabled={loading}>
            {loading
              ? "Memproses..."
              : { login: "Masuk", register: "Daftar", forgot: "Kirim Tautan Reset", reset: "Simpan Password" }[mode]}
          </button>

          {/* DEMO MODE SHORTCUT */}
          <div className="relative py-0.5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-violet-200 dark:border-white/10" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white/90 px-2.5 text-slate-400 dark:bg-slate-900 dark:text-slate-500">
                atau coba langsung
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={enterDemoMode}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand/30 bg-violet-50/80 py-2.5 text-xs font-bold text-brand shadow-sm transition active:scale-95 hover:bg-violet-100 dark:bg-white/5 dark:text-violet-300 dark:hover:bg-white/10"
          >
            <Sparkles size={15} />
            <span>Masuk Mode Demo / Tamu</span>
            <ArrowRight size={13} />
          </button>

          <p className="text-center text-[10px] text-slate-400">
            *Mode demo memungkinkan Anda menjelajahi seluruh fitur & UI/UX tanpa akun Supabase.
          </p>

          <div className="space-y-1 text-center text-xs pt-0.5">
            {mode === "login" && (
              <>
                <p>
                  <Link className="text-brand hover:underline" href="/forgot-password">
                    Lupa password?
                  </Link>
                </p>
                <p className="text-slate-500">
                  Belum punya akun?{" "}
                  <Link className="font-semibold text-brand hover:underline" href="/register">
                    Daftar di sini
                  </Link>
                </p>
              </>
            )}
            {mode === "register" && (
              <p className="text-slate-500">
                Sudah punya akun?{" "}
                <Link className="font-semibold text-brand hover:underline" href="/login">
                  Masuk di sini
                </Link>
              </p>
            )}
            {mode === "forgot" && (
              <p>
                <Link className="text-brand hover:underline" href="/login">
                  Kembali ke login
                </Link>
              </p>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
