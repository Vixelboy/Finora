import { rupiah } from "./format";
const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export interface HealthInput { income: number; expense: number; mandatory: number; prevExpense: number | null; txCount: number; daysLogged: number; daysElapsed: number;
  budgets: { name: string; used: number; limit: number }[]; unpaidBills: number; overdueBills: number; totalBills: number; }
export function computeHealth(h: HealthInput) {
  const insights: string[] = [];
  if (h.txCount < 3) return { score: null as number | null, label: "Data belum cukup", insights: ["Catat minimal 3 transaksi bulan ini untuk melihat kondisi keuanganmu."] };
  const parts: [number, number][] = [];
  if (h.income > 0) {
    parts.push([clamp(50 + ((h.income - h.expense) / h.income) * 250), 30]);
    const share = h.mandatory / h.income; parts.push([clamp(100 - Math.max(0, share - 0.5) * 200), 20]);
  } else parts.push([h.expense > 0 ? 20 : 50, 30]);
  if (h.budgets.length) { const mx = Math.max(...h.budgets.map((b) => (b.used / b.limit) * 100)); parts.push([clamp(100 - Math.max(0, mx - 70) * (80 / 30)), 20]); }
  if (h.totalBills) parts.push([clamp(100 - h.overdueBills * 30 - (h.unpaidBills - h.overdueBills) * 10), 15]);
  if (h.daysElapsed >= 7) parts.push([clamp((h.daysLogged / h.daysElapsed / 0.5) * 100), 15]);
  const w = parts.reduce((a, p) => a + p[1], 0); const score = Math.round(parts.reduce((a, p) => a + p[0] * p[1], 0) / w);
  if (h.income > 0 && h.expense > h.income) insights.push(`Pengeluaran melebihi pemasukan sebesar ${rupiah(h.expense - h.income)}.`);
  if (h.prevExpense && h.prevExpense > 0) insights.push(h.expense > h.prevExpense ? "Pengeluaran bulan ini lebih besar dibanding bulan lalu." : "Pengeluaran bulan ini lebih kecil dibanding bulan lalu 👏");
  h.budgets.map((b) => ({ ...b, pct: Math.round((b.used / b.limit) * 100) })).filter((b) => b.pct >= 70).sort((a, b) => b.pct - a.pct).slice(0, 2)
    .forEach((b) => insights.push(`Pengeluaran ${b.name.toLowerCase()} sudah mencapai ${b.pct}% dari anggaran.`));
  if (h.unpaidBills > 0) insights.push(`Masih ada ${h.unpaidBills} tagihan yang belum lunas.`);
  if (h.income > 0 && h.mandatory / h.income > 0.6) insights.push("Pengeluaran wajib sudah lebih dari 60% pemasukan.");
  if (!insights.length) insights.push("Keuanganmu terlihat stabil bulan ini. Pertahankan! ✨");
  return { score, label: score >= 75 ? "Sehat" : score >= 50 ? "Cukup" : "Perlu perhatian", insights };
}
