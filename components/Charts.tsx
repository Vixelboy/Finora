"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { rupiah } from "@/lib/format";

export const PALETTE = [
  "#7C3AED",
  "#7DD3FC",
  "#6EE7B7",
  "#C4B5FD",
  "#F9A8D4",
  "#FCD34D",
  "#FB923C",
  "#818CF8",
];

const tip = {
  borderRadius: 12,
  border: "1px solid rgba(255, 255, 255, 0.4)",
  backgroundColor: "rgba(15, 23, 42, 0.94)",
  color: "#f8fafc",
  boxShadow: "0 6px 16px rgba(124, 58, 237, 0.2)",
  fontSize: "11px",
  padding: "6px 10px",
};

const short = (v: number) =>
  v >= 1e6 ? `${+(v / 1e6).toFixed(1)}jt` : v >= 1e3 ? `${Math.round(v / 1e3)}rb` : String(v);

export function FlowChart({ data }: { data: { label: string; income: number; expense: number }[] }) {
  return (
    <div className="h-44 sm:h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
          <XAxis dataKey="label" fontSize={9} tickLine={false} />
          <YAxis fontSize={9} tickFormatter={short} width={40} tickLine={false} />
          <Tooltip formatter={(v: any) => rupiah(v)} contentStyle={tip} />
          <Legend wrapperStyle={{ fontSize: "10px", paddingTop: "4px" }} />
          <Bar dataKey="income" name="Pemasukan" fill="#6EE7B7" radius={[4, 4, 0, 0]} />
          <Bar dataKey="expense" name="Pengeluaran" fill="#7C3AED" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryPie({ data }: { data: { name: string; value: number }[] }) {
  return (
    <div className="h-44 sm:h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={42}
            outerRadius={68}
            paddingAngle={2.5}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v: any) => rupiah(v)} contentStyle={tip} />
          <Legend wrapperStyle={{ fontSize: "10px", paddingTop: "4px" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
