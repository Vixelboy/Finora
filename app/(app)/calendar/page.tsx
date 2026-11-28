"use client";
import { useState } from "react";
import Calendar from "@/components/Calendar";
import { MonthFilter, PageHead } from "@/components/ui";

export default function CalendarPage() {
  const n = new Date();
  const [m, setM] = useState(n.getMonth() + 1);
  const [y, setY] = useState(n.getFullYear());

  return (
    <div className="space-y-2.5 sm:space-y-3.5">
      <PageHead title="Kalender" subtitle="Histori dan jadwal keuangan per tanggal">
        <MonthFilter
          m={m}
          y={y}
          onChange={(a, b) => {
            setM(a);
            setY(b);
          }}
        />
      </PageHead>
      <Calendar m={m} y={y} />
    </div>
  );
}
