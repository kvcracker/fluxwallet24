import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader } from "@/components/flux/PageHeader";
import { TxRow, txLabel } from "@/components/flux/TxRow";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtDate, requestsQuery, taka, txQuery, useProfile } from "@/lib/wallet";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "History — Flux Wallet" }, { name: "description", content: "Your Flux Wallet transaction history." }, { property: "og:title", content: "History — Flux Wallet" }, { property: "og:description", content: "Transaction history." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: HistoryPage,
});

const tabs = ["All", "Sent", "Received", "Requests"] as const;

function HistoryPage() {
  const { data: p } = useProfile();
  const { data: txs } = useQuery(txQuery(200));
  const { data: reqs } = useQuery(requestsQuery());
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");
  const me = p?.id ?? "";
  const list = (txs ?? []).filter((t) => tab === "All" || (tab === "Received" ? txLabel(t, me).incoming : !txLabel(t, me).incoming));
  return (
    <div>
      <PageHeader title="History" />
      <div className="flex gap-2 overflow-x-auto px-4 pb-3">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm ${tab === t ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{t}</button>
        ))}
      </div>
      <div className="mx-4 rounded-3xl border bg-card p-1">
        {tab === "Requests" ? (
          (reqs ?? []).length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No deposit or withdrawal requests.</p> :
          (reqs ?? []).map((r) => (
            <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold capitalize">{r.kind} · {r.method_name}</p>
                <p className="truncate text-xs text-muted-foreground">{fmtDate(r.created_at)}{r.admin_note ? ` · ${r.admin_note}` : ""}</p>
              </div>
              <div className="text-right">
                <p className="font-bold tabular-nums">{taka(r.amount)}</p>
                <StatusBadge s={r.status} />
              </div>
            </div>
          ))
        ) : !txs ? <Skeleton className="m-3 h-12" /> : list.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Nothing here yet.</p>
        ) : list.map((t) => <TxRow key={t.id} t={t} me={me} />)}
      </div>
    </div>
  );
}

export function StatusBadge({ s }: { s: string }) {
  const cls = s === "approved" || s === "completed" ? "bg-success/15 text-success" : s === "rejected" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning";
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${cls}`}>{s}</span>;
}
