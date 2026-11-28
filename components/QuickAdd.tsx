"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Plus,
  Receipt,
  Target,
  X,
  ChevronRight,
} from "lucide-react";
import { Modal } from "./ui";
import { BillForm, BudgetForm, ExpenseForm, IncomeForm } from "./forms";

const opts = [
  {
    k: "expense",
    label: "Pengeluaran Baru",
    sub: "Catat belanja, makan, transport, pos harian",
    icon: ArrowUpCircle,
    color: "from-rose-500 to-pink-500",
  },
  {
    k: "income",
    label: "Pemasukan Baru",
    sub: "Gaji, bonus, transfer masuk, pendapatan",
    icon: ArrowDownCircle,
    color: "from-emerald-500 to-teal-500",
  },
  {
    k: "bill",
    label: "Tagihan Baru",
    sub: "Listrik, WiFi, kos, cicilan bulanan",
    icon: Receipt,
    color: "from-amber-500 to-orange-500",
  },
  {
    k: "budget",
    label: "Batas Anggaran",
    sub: "Atur limit pengeluaran kategori bulan ini",
    icon: Target,
    color: "from-sky-500 to-indigo-500",
  },
] as const;

export default function QuickAdd() {
  const [menu, setMenu] = useState(false);
  const [k, setK] = useState<string | null>(null);
  const close = () => setK(null);

  useEffect(() => {
    const handleOpen = () => setMenu(true);
    window.addEventListener("finora:open-quick-add", handleOpen);
    return () => window.removeEventListener("finora:open-quick-add", handleOpen);
  }, []);

  const selectOption = (optKey: string) => {
    setMenu(false);
    setK(optKey);
  };

  return (
    <>
      {/* DESKTOP FLOATING FAB */}
      <div className="fixed bottom-6 right-6 z-30 hidden md:flex">
        <motion.button
          aria-label="Tambah cepat"
          onClick={() => setMenu(!menu)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-brand to-indigo-500 text-white shadow-lg shadow-violet-500/30"
        >
          <Plus size={24} className={menu ? "rotate-45 transition-transform" : "transition-transform"} />
        </motion.button>
      </div>

      {/* QUICK ADD ACTION SHEET */}
      <AnimatePresence>
        {menu && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end sm:items-center sm:justify-center">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenu(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />

            {/* Bottom Sheet */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 360 }}
              className="relative z-10 w-full rounded-t-[28px] border-t border-white/80 bg-white/95 px-4 pt-2.5 pb-[max(1.2rem,env(safe-area-inset-bottom))] shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95 sm:max-w-md sm:rounded-2xl sm:border sm:pb-5"
            >
              {/* Drag Handle */}
              <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Catat Cepat</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Pilih jenis transaksi finansial</p>
                </div>
                <button
                  onClick={() => setMenu(false)}
                  className="grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Options list */}
              <div className="space-y-2">
                {opts.map((o) => (
                  <button
                    key={o.k}
                    onClick={() => selectOption(o.k)}
                    className="flex w-full items-center justify-between rounded-xl border border-violet-100/70 bg-white/80 p-2.5 sm:p-3 text-left transition-all duration-75 active:scale-[0.98] hover:bg-violet-50/70 dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-tr ${o.color} text-white shadow-sm`}
                      >
                        <o.icon size={17} />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">{o.label}</p>
                        <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 leading-tight">{o.sub}</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-400" />
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Forms Modals */}
      <Modal open={k === "income"} onClose={close} title="Tambah Pemasukan">
        <IncomeForm onDone={close} />
      </Modal>
      <Modal open={k === "expense"} onClose={close} title="Tambah Pengeluaran">
        <ExpenseForm onDone={close} />
      </Modal>
      <Modal open={k === "bill"} onClose={close} title="Tambah Tagihan">
        <BillForm onDone={close} />
      </Modal>
      <Modal open={k === "budget"} onClose={close} title="Tambah Batas Anggaran">
        <BudgetForm onDone={close} />
      </Modal>
    </>
  );
}
