export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n) || 0);
export const pad = (n: number) => String(n).padStart(2, "0");
export const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const dstr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dstr(new Date());
export const fmtDate = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
export const addDays = (s: string, n: number) => { const d = new Date(s + "T00:00:00"); d.setDate(d.getDate() + n); return dstr(d); };
export const sum = (rows: any[] | null | undefined, k = "amount") => (rows ?? []).reduce((a, r) => a + Number(r[k] || 0), 0);
export const monthRange = (year: number, month: number) => {
  const n = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
  return { from: `${year}-${pad(month)}-01`, to: `${n.y}-${pad(n.m)}-01` }; // from <= d < to
};
export const yearRange = (y: number) => ({ from: `${y}-01-01`, to: `${y + 1}-01-01` });
export const weekRange = (s: string) => { // Senin–Minggu
  const d = new Date(s + "T00:00:00"); const off = (d.getDay() + 6) % 7; const from = addDays(s, -off);
  return { from, to: addDays(from, 7) };
};
