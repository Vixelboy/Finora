"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { z } from "zod";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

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
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl || supabaseUrl.includes("placeholder")) {
      toast.error("Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL & ANON_KEY terlebih dahulu.");
      return;
    }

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
        router.refresh();
        return;
      }

      const p = schema.safeParse({ email: f.get("email"), password: f.get("password") });
      if (!p.success) return toast.error(p.error.issues[0].message);

      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword(p.data);
        if (error) {
          if (
            error.message.includes("Failed to fetch") ||
            error.message.includes("Invalid API key") ||
            error.message.includes("network")
          ) {
            toast.error("Gagal terhubung ke server Supabase. Periksa koneksi internet atau konfigurasi API key.");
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
            toast.error("Gagal terhubung ke server Supabase. Periksa koneksi internet atau konfigurasi API key.");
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

  const titles = {
    login: "Selamat datang kembali 👋",
    register: "Mulai atur uangmu dengan santai ✨",
    forgot: "Lupa password? Tenang 💜",
    reset: "Buat password baru",
  };

  return (
    <main className="grid min-h-screen place-items-center p-4 pt-safe pb-safe">
      <div className="w-full max-w-sm space-y-3">
        <form onSubmit={submit} className="clay-card w-full space-y-3.5 p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <div
              className="clay-icon-primary grid h-10 w-10 place-items-center rounded-2xl shadow-clay-sm"
              style={{ background: "var(--clay-theme-gradient)" }}
            >
              <Sparkles size={19} className="drop-shadow-sm" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight" style={{ color: "var(--clay-primary)" }}>
                FINORA
              </h1>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">3D Clay Finance</p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{titles[mode]}</p>

          {mode === "register" && (
            <input name="name" required placeholder="Nama Lengkap" className="clay-input text-sm" autoComplete="name" />
          )}
          {mode !== "reset" && (
            <input
              name="email"
              type="email"
              required
              placeholder="Email"
              className="clay-input text-sm"
              autoComplete="email"
              inputMode="email"
            />
          )}
          {mode !== "forgot" && (
            <input
              name="password"
              type="password"
              required
              placeholder={mode === "reset" ? "Password baru (min. 8 karakter)" : "Password (min. 8 karakter)"}
              className="clay-input text-sm"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          )}

          <button className="clay-btn w-full !py-3 text-sm font-bold" disabled={loading}>
            {loading
              ? "Memproses..."
              : { login: "Masuk", register: "Daftar", forgot: "Kirim Tautan Reset", reset: "Simpan Password" }[mode]}
          </button>

          <div className="space-y-1.5 text-center text-xs pt-1">
            {mode === "login" && (
              <>
                <p>
                  <Link className="font-semibold text-brand hover:underline" href="/forgot-password">
                    Lupa password?
                  </Link>
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  Belum punya akun?{" "}
                  <Link className="font-bold text-brand hover:underline" href="/register">
                    Daftar di sini
                  </Link>
                </p>
              </>
            )}
            {mode === "register" && (
              <p className="text-slate-500 dark:text-slate-400">
                Sudah punya akun?{" "}
                <Link className="font-bold text-brand hover:underline" href="/login">
                  Masuk di sini
                </Link>
              </p>
            )}
            {mode === "forgot" && (
              <p>
                <Link className="font-semibold text-brand hover:underline" href="/login">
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
