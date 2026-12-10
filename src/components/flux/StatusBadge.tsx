export function StatusBadge({ s }: { s: string }) {
  const cls = s === "approved" || s === "completed" || s === "active" ? "bg-success/15 text-success" : s === "rejected" || s === "frozen" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning";
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${cls}`}>{s}</span>;
}
