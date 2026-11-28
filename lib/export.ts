export function downloadBlob(content: BlobPart, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type })); const a = document.createElement("a");
  a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}
export function toCSV(headers: string[], rows: (string | number | null)[][]) {
  const esc = (v: any) => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return "\uFEFF" + [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
}
export const downloadCSV = (name: string, headers: string[], rows: any[][]) => downloadBlob(toCSV(headers, rows), name, "text/csv;charset=utf-8");
export async function downloadPDF(name: string, title: string, summary: string[], headers: string[], rows: any[][]) {
  const { jsPDF } = await import("jspdf"); const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF(); doc.setFontSize(18); doc.setTextColor(124, 58, 237); doc.text("FINORA", 14, 16);
  doc.setFontSize(12); doc.setTextColor(30); doc.text(title, 14, 24);
  doc.setFontSize(10); summary.forEach((l, i) => doc.text(l, 14, 32 + i * 6));
  autoTable(doc, { startY: 34 + summary.length * 6, head: [headers], body: rows, headStyles: { fillColor: [124, 58, 237] }, styles: { fontSize: 8 } });
  doc.save(name);
}
