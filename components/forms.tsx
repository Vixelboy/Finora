"use client";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Pencil, Trash2, Check, Plus } from "lucide-react";
import { ok, refresh, save, sb, uid } from "@/lib/db";
import { useData } from "@/lib/use-data";
import { MONTHS, rupiah, today } from "@/lib/format";
import { Field, Submit } from "./ui";

const bool = z.preprocess((v) => v === "on" || v === true, z.boolean());
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid");
const money = (m = "Nominal harus lebih dari 0") => z.coerce.number({ invalid_type_error: m }).positive(m).max(99999999999);
const note = z.string().max(500).nullable().optional();
const name = z.string({ required_error: "Nama wajib diisi" }).trim().min(1, "Nama wajib diisi").max(120);
const cat = z.string().uuid().nullable().optional();
const period = z.enum(["daily", "weekly", "monthly"]);

export const useCats = (kind: "income" | "expense") =>
  useData(async () => ok(await sb().from("expense_categories").select("*").eq("kind", kind).order("name")) as any[], [kind]);

function useSubmit(table: string, schema: z.ZodTypeAny, id: string | undefined, onDone: () => void, extra?: any, conflict?: string) {
  const [busy, setBusy] = useState(false);
  return { busy, onSubmit: async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    const good = await save(table, schema, e.currentTarget, id, extra, conflict);
    setBusy(false); if (good) onDone();
  } };
}
const CatSelect = ({ cats, def, onChange }: { cats: any[]; def?: string; onChange?: (v: string) => void }) => (
  <select name="category_id" defaultValue={def ?? ""} className="input" onChange={(e) => onChange?.(e.target.value)}>
    <option value="">Tanpa kategori</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>);

export function IncomeForm({ initial, onDone }: { initial?: any; onDone: () => void }) {
  const { data: cats } = useCats("income");
  const schema = z.object({ name, amount: money(), income_date: date, category_id: cat, note });
  const { busy, onSubmit } = useSubmit("incomes", schema, initial?.id, onDone);
  return (<form onSubmit={onSubmit} className="space-y-3">
    <Field label="Nama pemasukan"><input name="name" required defaultValue={initial?.name} className="input" placeholder="Gaji November" /></Field>
    <Field label="Nominal (Rp)"><input name="amount" type="number" min="1" step="any" required defaultValue={initial?.amount} className="input" inputMode="numeric" /></Field>
    <Field label="Tanggal"><input name="income_date" type="date" required defaultValue={initial?.income_date ?? today()} className="input" /></Field>
    <Field label="Kategori"><CatSelect cats={cats ?? []} def={initial?.category_id} /></Field>
    <Field label="Catatan"><textarea name="note" defaultValue={initial?.note ?? ""} className="input" rows={2} /></Field>
    <Submit busy={busy} /></form>);
}

export function ExpenseForm({ initial, onDone }: { initial?: any; onDone: () => void }) {
  const { data: cats } = useCats("expense");
  const [per, setPer] = useState(initial?.period_type ?? "daily");
  const schema = z.object({ name, amount: money(), expense_date: date, category_id: cat, period_type: period, is_mandatory: bool, note });
  const { busy, onSubmit } = useSubmit("expenses", schema, initial?.id, onDone);
  return (<form onSubmit={onSubmit} className="space-y-2.5">
    <Field label="Nama pengeluaran"><input name="name" required defaultValue={initial?.name} className="input text-xs" placeholder="Makan siang" /></Field>
    <Field label="Nominal (Rp)"><input name="amount" type="number" min="1" step="any" required defaultValue={initial?.amount} className="input text-xs" inputMode="numeric" /></Field>
    <Field label="Tanggal"><input name="expense_date" type="date" required defaultValue={initial?.expense_date ?? today()} className="input text-xs" /></Field>
    <Field label="Kategori"><CatSelect cats={cats ?? []} def={initial?.category_id} onChange={(v) => { const c = cats?.find((x) => x.id === v); if (c?.period_type) setPer(c.period_type); }} /></Field>
    <Field label="Jenis periode"><select name="period_type" value={per} onChange={(e) => setPer(e.target.value)} className="input text-xs">
      <option value="daily">Harian</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option></select></Field>
    <label className="flex items-center gap-2 rounded-xl bg-violet-100/70 p-2 text-xs font-medium dark:bg-white/10"><input type="checkbox" name="is_mandatory" defaultChecked={initial?.is_mandatory} className="h-3.5 w-3.5 accent-violet-600" />⭐ Pengeluaran wajib (prioritas)</label>
    <Field label="Catatan"><textarea name="note" defaultValue={initial?.note ?? ""} className="input text-xs" rows={2} /></Field>
    <Submit busy={busy} /></form>);
}

export function BillForm({ initial, onDone }: { initial?: any; onDone: () => void }) {
  const schema = z.object({ name, amount: money(), due_date: date, recurring: bool });
  const { busy, onSubmit } = useSubmit("bills", schema, initial?.id, onDone);
  return (<form onSubmit={onSubmit} className="space-y-2.5">
    <Field label="Nama tagihan"><input name="name" required defaultValue={initial?.name} className="input text-xs" placeholder="Listrik / WiFi / Kos" /></Field>
    <Field label="Nominal tagihan (Rp)"><input name="amount" type="number" min={initial?.paid_amount || 1} step="any" required defaultValue={initial?.amount} className="input text-xs" inputMode="numeric" /></Field>
    <Field label="Tanggal jatuh tempo"><input name="due_date" type="date" required defaultValue={initial?.due_date ?? today()} className="input text-xs" /></Field>
    <label className="flex items-center gap-2 rounded-xl bg-violet-100/70 p-2 text-xs font-medium dark:bg-white/10"><input type="checkbox" name="recurring" defaultChecked={initial?.recurring} className="h-3.5 w-3.5 accent-violet-600" />🔁 Berulang setiap bulan</label>
    <Submit busy={busy} /></form>);
}

export function PayForm({ bill, onDone }: { bill: any; onDone: () => void }) {
  const remaining = Number(bill.amount) - Number(bill.paid_amount);
  const schema = z.object({ bill_id: z.string().uuid(), amount: money().refine((v) => v <= remaining, `Maksimal ${rupiah(remaining)}`), paid_at: date, note });
  const { busy, onSubmit } = useSubmit("bill_payments", schema, undefined, onDone, { bill_id: bill.id });
  return (<form onSubmit={onSubmit} className="space-y-2.5">
    <div className="rounded-xl bg-violet-100/70 p-2 text-xs dark:bg-white/10">Total {rupiah(bill.amount)} · Sudah dibayar {rupiah(bill.paid_amount)} · <b>Sisa {rupiah(remaining)}</b></div>
    <Field label="Nominal pembayaran (Rp)"><input name="amount" type="number" min="1" max={remaining} step="any" required defaultValue={remaining} className="input text-xs" /></Field>
    <Field label="Tanggal bayar"><input name="paid_at" type="date" required defaultValue={today()} className="input text-xs" /></Field>
    <Field label="Catatan"><input name="note" className="input text-xs" /></Field>
    <Submit busy={busy}>Bayar</Submit></form>);
}

export function BudgetForm({ initial, onDone, month, year }: { initial?: any; onDone: () => void; month?: number; year?: number }) {
  const { data: cats } = useCats("expense"); const now = new Date();
  const schema = z.object({ category_id: z.string({ required_error: "Pilih kategori" }).uuid("Pilih kategori"), month: z.coerce.number().int().min(1).max(12), year: z.coerce.number().int().min(2000).max(2100), limit_amount: money("Batas harus lebih dari 0") });
  const { busy, onSubmit } = useSubmit("budgets", schema, initial?.id, onDone, undefined, "user_id,category_id,month,year");
  return (<form onSubmit={onSubmit} className="space-y-3">
    <Field label="Kategori"><select name="category_id" required defaultValue={initial?.category_id ?? ""} className="input"><option value="">Pilih kategori</option>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
    <div className="grid grid-cols-2 gap-3">
      <Field label="Bulan"><select name="month" defaultValue={initial?.month ?? month ?? now.getMonth() + 1} className="input">{MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select></Field>
      <Field label="Tahun"><input name="year" type="number" defaultValue={initial?.year ?? year ?? now.getFullYear()} className="input" /></Field></div>
    <Field label="Batas pengeluaran (Rp)"><input name="limit_amount" type="number" min="1" step="any" required defaultValue={initial?.limit_amount} className="input" /></Field>
    <Submit busy={busy} /></form>);
}

export function SavingForm({ initial, onDone }: { initial?: any; onDone: () => void }) {
  const schema = z.object({ name, target_amount: z.preprocess((v) => (v == null || v === "" ? null : Number(v)), z.number().positive("Target harus lebih dari 0").nullable()), remind_date: date,
    remind_time: z.string().regex(/^\d{2}:\d{2}/, "Jam tidak valid"), frequency: z.enum(["once", "daily", "weekly", "monthly"]), is_active: bool });
  const { busy, onSubmit } = useSubmit("savings_reminders", schema, initial?.id, onDone);
  return (<form onSubmit={onSubmit} className="space-y-3">
    <Field label="Nama pengingat"><input name="name" required defaultValue={initial?.name} className="input" placeholder="Nabung gadget baru" /></Field>
    <Field label="Target nominal (opsional)"><input name="target_amount" type="number" min="1" step="any" defaultValue={initial?.target_amount ?? ""} className="input" /></Field>
    <div className="grid grid-cols-2 gap-3">
      <Field label="Tanggal"><input name="remind_date" type="date" required defaultValue={initial?.remind_date ?? today()} className="input" /></Field>
      <Field label="Jam"><input name="remind_time" type="time" required defaultValue={(initial?.remind_time ?? "09:00").slice(0, 5)} className="input" /></Field></div>
    <Field label="Frekuensi"><select name="frequency" defaultValue={initial?.frequency ?? "once"} className="input">
      <option value="once">Sekali</option><option value="daily">Harian</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option></select></Field>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={initial?.is_active ?? true} className="accent-violet-600" /> Aktif</label>
    <Submit busy={busy} /></form>);
}

export function CategoryManager({ kind }: { kind: "income" | "expense" }) {
  const { data: cats } = useCats(kind); const [edit, setEdit] = useState<{ id: string; v: string } | null>(null); const [nv, setNv] = useState(""); const [np, setNp] = useState("daily");
  async function add() {
    const n = nv.trim(); if (!n) return toast.error("Nama kategori wajib diisi");
    const { error } = await sb().from("expense_categories").insert({ user_id: await uid(), kind, name: n, period_type: kind === "expense" ? np : null });
    if (error) return toast.error(error.code === "23505" ? "Kategori sudah ada" : error.message); setNv(""); refresh();
  }
  async function rename() {
    if (!edit || !edit.v.trim()) return;
    const { error } = await sb().from("expense_categories").update({ name: edit.v.trim() }).eq("id", edit.id);
    if (error) return toast.error(error.code === "23505" ? "Nama sudah dipakai" : error.message); setEdit(null); refresh();
  }
  async function del(c: any) {
    if (!confirm(`Hapus kategori "${c.name}"? Transaksi lama tetap ada tanpa kategori.`)) return;
    const { error } = await sb().from("expense_categories").delete().eq("id", c.id); if (error) toast.error(error.message); else refresh();
  }
  return (<div className="space-y-2.5">
    <div className="flex gap-2"><input value={nv} onChange={(e) => setNv(e.target.value)} placeholder="Kategori baru" className="input text-xs" />
      {kind === "expense" && <select value={np} onChange={(e) => setNp(e.target.value)} className="input !w-28 text-xs"><option value="daily">Harian</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option></select>}
      <button onClick={add} aria-label="Tambah kategori" className="btn !px-3"><Plus size={16} /></button></div>
    <ul className="max-h-64 space-y-1 overflow-y-auto">{(cats ?? []).map((c) => (
      <li key={c.id} className="flex items-center gap-2 rounded-xl bg-violet-50 px-2.5 py-1.5 dark:bg-white/5">
        {edit?.id === c.id ? <><input autoFocus value={edit?.v ?? ""} onChange={(e) => setEdit({ id: c.id, v: e.target.value })} className="input !py-0.5 text-xs" /><button onClick={rename} aria-label="Simpan"><Check size={15} /></button></>
          : <><span className="flex-1 text-xs">{c.name}{c.period_type && <em className="ml-1.5 text-[10px] opacity-50">{{ daily: "harian", weekly: "mingguan", monthly: "bulanan" }[c.period_type as "daily"]}</em>}</span>
            <button onClick={() => setEdit({ id: c.id, v: c.name })} aria-label="Ubah nama"><Pencil size={13} /></button>
            <button onClick={() => del(c)} aria-label="Hapus" className="text-rose-500"><Trash2 size={13} /></button></>}
      </li>))}</ul></div>);
}
