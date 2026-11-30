import { fmtDate, addDays, monthRange, pad, rupiah, sum, today } from "./format";
import { ok, sb, spendByCategory, uid } from "./db";

export async function syncNotifications(prefs: any = {}, levels: number[] = [70, 90, 100]) {
  const s = sb(); const user_id = await uid(); const rows: any[] = []; const t = today(); const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1;
  if (prefs.bills !== false) {
    const bills = ok(await s.from("bills_view").select("*").neq("display_status", "paid").lte("due_date", addDays(t, 3)));
    bills.forEach((b: any) => { const od = b.display_status === "overdue";
      rows.push({ user_id, type: od ? "bill_overdue" : "bill_due", ref_key: `${od ? "od" : "due"}:${b.id}`,
        title: od ? `Tagihan ${b.name} terlambat` : `Tagihan ${b.name} segera jatuh tempo`, body: `Sisa ${rupiah(b.remaining)} · jatuh tempo ${fmtDate(b.due_date)}` }); });
  }
  if (prefs.budget !== false) {
    const budgets = ok(await s.from("budgets").select("*,expense_categories(name)").eq("month", m).eq("year", y)); const spent = await spendByCategory(y, m);
    const lv = [...levels].sort((a, b) => a - b);
    budgets.forEach((b: any) => { const pct = ((spent[b.category_id] || 0) / Number(b.limit_amount)) * 100; const hit = lv.filter((l) => pct >= l).pop();
      if (hit) rows.push({ user_id, type: "budget", ref_key: `budget:${b.id}:${y}-${m}:${hit}`, title: `Anggaran ${b.expense_categories?.name ?? ""} ${hit >= 100 ? "habis" : `mencapai ${hit}%`}`, body: `Terpakai ${rupiah(spent[b.category_id] || 0)} dari ${rupiah(b.limit_amount)}` }); });
  }
  if (prefs.saving !== false) {
    const sv = ok(await s.from("savings_reminders").select("*").eq("is_active", true).eq("status", "pending").lte("remind_date", t));
    sv.forEach((r: any) => rows.push({ user_id, type: "saving", ref_key: `saving:${r.id}:${r.remind_date}`, title: `Waktunya menabung: ${r.name}`, body: r.target_amount ? `Target ${rupiah(r.target_amount)}` : "Sisihkan sedikit uangmu ya 💜" }));
  }
  if (prefs.summary !== false) {
    const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1; const { from, to } = monthRange(py, pm);
    const [i, e] = await Promise.all([s.from("incomes").select("amount").gte("income_date", from).lt("income_date", to), s.from("expenses").select("amount").gte("expense_date", from).lt("expense_date", to)]);
    const inc = sum(ok(i)), exp = sum(ok(e));
    if (inc || exp) rows.push({ user_id, type: "summary", ref_key: `summary:${py}-${pad(pm)}`, title: `Ringkasan ${pm}/${py}`, body: `Pemasukan ${rupiah(inc)} · Pengeluaran ${rupiah(exp)} · Selisih ${rupiah(inc - exp)}` });
  }
  if (!rows.length) return;
  const upsertQuery: any = s.from("notifications").upsert(rows, { onConflict: "user_id,ref_key", ignoreDuplicates: true });
  const res = typeof upsertQuery.select === "function" ? await upsertQuery.select() : await upsertQuery;
  const data = res?.data;
  if (data?.length) {
    if ("Notification" in window && Notification.permission === "granted")
      data.slice(0, 3).forEach((n: any) => { try { new Notification(n.title, { body: n.body ?? "", icon: "/icons/icon-192.png" }); } catch {} });
    window.dispatchEvent(new Event("finora:refresh"));
  }
}
