# FINORA — Smart Finance Tracker (PWA & Mobile-First)

Aplikasi pengelola keuangan pribadi modern & cerdas untuk Gen Z, dirancang khusus dengan **UI/UX Native Mobile App**, dukungan **Progressive Web App (PWA)** penuh, dan siap dideploy langsung di **Vercel** dengan basis data **Supabase**.

---

## 📱 Fitur Utama & Keunggulan Mobile Native
- **Native Mobile Experience**:
  - **Bottom Dock Navigation** dengan 5 tombol cepat: Beranda, Transaksi, Quick Add `(+)` di tengah dengan haptic feedback, Tagihan, dan Menu Lengkap.
  - **Mobile Header (App Bar)** dengan avatar profil, sapaan dinamis, toggle dark/light mode, dan badge counter notifikasi unread.
  - **Native Bottom Sheet** untuk semua modal & form (lengkap dengan handle pill geser, rounded top 32px, dan pencegah scroll bounce iOS).
  - **Mode Privasi (Sembunyikan Saldo)** dengan ikon mata untuk menjaga kerahasiaan nominal saat membuka aplikasi di tempat umum/transportasi.
  - **Safe-Area Insets** yang mendukung penuh Dynamic Island, iPhone notch, dan Android gesture bar (`env(safe-area-inset-top)` & `env(safe-area-inset-bottom)`).
  - **No Auto-Zoom iOS**: Ukuran font input disesuaikan agar Safari iOS tidak melakukan zoom otomatis saat mengetik.
- **PWA (Progressive Web App)**:
  - Layar penuh (*standalone display*) tanpa address bar browser.
  - **Smart Install Banner**: Mendeteksi perangkat Android/Desktop untuk instalasi 1-klik, serta panduan visual langkah demi langkah untuk iOS Safari (Share > Tambah ke Layar Utama).
  - Service Worker dengan strategi Cache-First untuk aset statis/font/ikon, dan Network-First untuk transaksi data keuangan realtime.
  - Offline banner otomatis saat koneksi terputus.
  - Pintasan cepat (*App Shortcuts*) saat menekan lama ikon aplikasi di homescreen.
- **Manajemen Finansial Lengkap**:
  - **Dashboard**: Hero Wallet Card, Financial Health Score (0–100) dengan saran cerdas, grafik arus kas bulanan, dan ringkasan anggaran.
  - **Pemasukan & Pengeluaran**: Filter tanggal, kategori dinamis, penandaan Pengeluaran Wajib (⭐ Prioritas) vs Opsional.
  - **Tagihan (Bills)**: Tagihan rutin bulanan otomatis terbuat saat bulan berganti, pelacakan jatuh tempo, bayar bertahap atau lunas dengan trigger otomatis ke pengeluaran (tanpa double counting).
  - **Anggaran (Budget)**: Batas belanja per kategori dengan indikator visual persentase dan peringatan limit (70%, 90%, 100%).
  - **Tabungan (Savings)**: Pengingat disiplin menabung dengan target dan frekuensi (harian/mingguan/bulanan).
  - **Kalender Finansial**: Memetakan jadwal tagihan dan histori transaksi per hari.
  - **Analytics & Laporan**: Laporan periode harian/mingguan/bulanan/tahunan, serta ekspor dokumen **PDF** & **CSV**.
  - **Cadangan & Keamanan**: Ekspor/Restore data JSON, ganti password, dan hapus akun permanen (via API server Supabase Admin).

---

## 🚀 Panduan Setup & Deploy

### 1. Database Supabase
1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor**, salin dan jalankan seluruh isi file `supabase/migrations/0001_init.sql`.
   - Ini akan membuat semua tabel, view `bills_view`, fungsi RLS, bucket storage `avatars`, dan trigger sinkronisasi tagihan.
3. Buka **Project Settings** → **API**, catat:
   - `Project URL`
   - `anon public key`
   - `service_role secret` (hanya untuk server backend)
4. Buka **Authentication** → **URL Configuration**:
   - **Site URL**: Domain aplikasi Vercel kamu (misal: `https://finora-app.vercel.app` atau `http://localhost:3000`)
   - **Redirect URLs**:
     - `https://<domain-kamu>/auth/callback`
     - `http://localhost:3000/auth/callback`

### 2. Jalankan Lokal
1. Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Isi nilai kredensial Supabase kamu di `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
   ```
3. Jalankan development server:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` di browser.

### 3. Deploy ke Vercel
1. Push repositori ini ke GitHub / GitLab / Bitbucket.
2. Buka dashboard [Vercel](https://vercel.com) → **Add New** → **Project** → Pilih repositori Finora.
3. Di bagian **Environment Variables**, tambahkan 3 variable:
   - `NEXT_PUBLIC_SUPABASE_URL` = URL Supabase kamu
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Anon Public Key Supabase kamu
   - `SUPABASE_SERVICE_ROLE_KEY` = Service Role Key (wajib untuk fitur Hapus Akun permanen via serverless API, tanpa prefix `NEXT_PUBLIC_`)
4. Klik **Deploy**. Vercel akan otomatis melakukan build dan aplikasi siap digunakan!
