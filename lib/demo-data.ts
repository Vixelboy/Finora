import { today, addDays, pad } from "./format";

export function getInitialDemoData() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const t = today();

  const categories = [
    { id: "cat-inc-1", kind: "income", name: "Gaji Utama", period_type: null },
    { id: "cat-inc-2", kind: "income", name: "Freelance / Proyek", period_type: null },
    { id: "cat-inc-3", kind: "income", name: "Bonus & Cashback", period_type: null },
    { id: "cat-exp-1", kind: "expense", name: "Makan & Minum", period_type: "daily" },
    { id: "cat-exp-2", kind: "expense", name: "Kopi & Jajan", period_type: "daily" },
    { id: "cat-exp-3", kind: "expense", name: "Sewa Kos / Tempat Tinggal", period_type: "monthly" },
    { id: "cat-exp-4", kind: "expense", name: "Belanja Bulanan", period_type: "monthly" },
    { id: "cat-exp-5", kind: "expense", name: "Transportasi & Bensin", period_type: "daily" },
    { id: "cat-exp-6", kind: "expense", name: "Tagihan & Utilitas", period_type: "monthly" },
  ];

  const incomes = [
    {
      id: "inc-1",
      name: "Gaji Bulan Ini",
      amount: 6800000,
      income_date: `${y}-${pad(m)}-01`,
      category_id: "cat-inc-1",
      note: "Transfer gaji kantor",
      expense_categories: { name: "Gaji Utama" },
    },
    {
      id: "inc-2",
      name: "Project UI/UX Freelance",
      amount: 1850000,
      income_date: `${y}-${pad(m)}-08`,
      category_id: "cat-inc-2",
      note: "Klien landing page",
      expense_categories: { name: "Freelance / Proyek" },
    },
    {
      id: "inc-3",
      name: "Cashback & Dividen",
      amount: 150000,
      income_date: `${y}-${pad(m)}-12`,
      category_id: "cat-inc-3",
      note: "Reksadana",
      expense_categories: { name: "Bonus & Cashback" },
    },
  ];

  const expenses = [
    {
      id: "exp-1",
      name: "Sewa Kosan Bulan Ini",
      amount: 1500000,
      expense_date: `${y}-${pad(m)}-02`,
      period_type: "monthly",
      is_mandatory: true,
      category_id: "cat-exp-3",
      note: "Kamar AC + WiFi",
      expense_categories: { name: "Sewa Kos / Tempat Tinggal" },
    },
    {
      id: "exp-2",
      name: "Belanja Kebutuhan Mingguan",
      amount: 450000,
      expense_date: `${y}-${pad(m)}-05`,
      period_type: "weekly",
      is_mandatory: true,
      category_id: "cat-exp-4",
      note: "Bahan makanan & sabun",
      expense_categories: { name: "Belanja Bulanan" },
    },
    {
      id: "exp-3",
      name: "Kopi & Nongkrong",
      amount: 75000,
      expense_date: `${y}-${pad(m)}-09`,
      period_type: "daily",
      is_mandatory: false,
      category_id: "cat-exp-2",
      note: "Kerja di cafe",
      expense_categories: { name: "Kopi & Jajan" },
    },
    {
      id: "exp-4",
      name: "Makan Siang & Malam",
      amount: 180000,
      expense_date: `${y}-${pad(m)}-11`,
      period_type: "daily",
      is_mandatory: true,
      category_id: "cat-exp-1",
      note: "Catering harian",
      expense_categories: { name: "Makan & Minum" },
    },
    {
      id: "exp-5",
      name: "Isi Bensin Motor",
      amount: 50000,
      expense_date: `${y}-${pad(m)}-13`,
      period_type: "daily",
      is_mandatory: true,
      category_id: "cat-exp-5",
      note: "Pertamax",
      expense_categories: { name: "Transportasi & Bensin" },
    },
  ];

  const bills = [
    {
      id: "bill-1",
      name: "WiFi Indihome / MyRepublic",
      amount: 320000,
      paid_amount: 0,
      due_date: `${y}-${pad(m)}-20`,
      status: "unpaid",
      display_status: "unpaid",
      remaining: 320000,
      recurring: true,
    },
    {
      id: "bill-2",
      name: "Listrik PLN Token",
      amount: 250000,
      paid_amount: 250000,
      due_date: `${y}-${pad(m)}-05`,
      status: "paid",
      display_status: "paid",
      remaining: 0,
      recurring: true,
    },
    {
      id: "bill-3",
      name: "Langganan Spotify & iCloud",
      amount: 85000,
      paid_amount: 0,
      due_date: `${y}-${pad(m)}-28`,
      status: "unpaid",
      display_status: "unpaid",
      remaining: 85000,
      recurring: true,
    },
  ];

  const budgets = [
    {
      id: "bud-1",
      category_id: "cat-exp-1",
      month: m,
      year: y,
      limit_amount: 1500000,
      expense_categories: { name: "Makan & Minum" },
    },
    {
      id: "bud-2",
      category_id: "cat-exp-2",
      month: m,
      year: y,
      limit_amount: 500000,
      expense_categories: { name: "Kopi & Jajan" },
    },
    {
      id: "bud-3",
      category_id: "cat-exp-4",
      month: m,
      year: y,
      limit_amount: 1000000,
      expense_categories: { name: "Belanja Bulanan" },
    },
  ];

  const savings = [
    {
      id: "sav-1",
      name: "Target Liburan Akhir Tahun",
      target_amount: 5000000,
      remind_date: addDays(t, 2),
      remind_time: "09:00:00",
      frequency: "weekly",
      is_active: true,
      status: "pending",
    },
    {
      id: "sav-2",
      name: "Dana Darurat 3 Bulan",
      target_amount: 15000000,
      remind_date: addDays(t, 5),
      remind_time: "10:00:00",
      frequency: "monthly",
      is_active: true,
      status: "pending",
    },
  ];

  const notifications = [
    {
      id: "notif-1",
      type: "bill_due",
      title: "Tagihan WiFi segera jatuh tempo",
      body: "Sisa Rp 320.000 · jatuh tempo dalam 3 hari",
      is_read: false,
      created_at: new Date().toISOString(),
    },
    {
      id: "notif-2",
      type: "budget",
      title: "Anggaran Belanja Bulanan mencapai 45%",
      body: "Terpakai Rp 450.000 dari limit Rp 1.000.000",
      is_read: true,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  const profile = {
    id: "demo-user-id",
    full_name: "Vixelboy",
    avatar_url: null,
    theme: "system",
    warn_levels: [70, 90, 100],
    notif_prefs: { bills: true, budget: true, saving: true, summary: true },
  };

  return {
    categories,
    incomes,
    expenses,
    bills,
    budgets,
    savings,
    notifications,
    profile,
  };
}

export const DEMO_DATA_VERSION = "finora_demo_v3";

export function initDemoStore(force = false) {
  if (typeof window === "undefined") return;
  const currentVer = localStorage.getItem("finora_demo_version");
  const hasExpenses = !!localStorage.getItem("finora_demo_expenses");

  if (force || currentVer !== DEMO_DATA_VERSION || !hasExpenses) {
    const data = getInitialDemoData();
    localStorage.setItem("finora_demo_categories", JSON.stringify(data.categories));
    localStorage.setItem("finora_demo_incomes", JSON.stringify(data.incomes));
    localStorage.setItem("finora_demo_expenses", JSON.stringify(data.expenses));
    localStorage.setItem("finora_demo_bills", JSON.stringify(data.bills));
    localStorage.setItem("finora_demo_budgets", JSON.stringify(data.budgets));
    localStorage.setItem("finora_demo_savings", JSON.stringify(data.savings));
    localStorage.setItem("finora_demo_notifications", JSON.stringify(data.notifications));
    localStorage.setItem("finora_demo_profile", JSON.stringify(data.profile));
    localStorage.setItem("finora_demo_version", DEMO_DATA_VERSION);
    localStorage.setItem("finora_demo_initialized", "true");
    localStorage.setItem("finora_demo", "true");
    document.cookie = "finora_demo=true; path=/; max-age=604800";
  }
}
