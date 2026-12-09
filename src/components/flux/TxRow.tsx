import { Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { fmtDate, taka } from "@/lib/wallet";

type Tx = { id: string; tx_ref: string; type: string; from_user: string | null; to_user: string | null; from_wallet: string | null; to_wallet: string | null; amount: number; method_name: string | null; created_at: string };

export function txLabel(t: Tx, me: string) {
  const incoming = t.to_user === me;
  if (t.type === "transfer") return { incoming, title: incoming ? `From ${t.from_wallet}` : `To ${t.to_wallet}`, kind: incoming ? "Received" : "Sent" };
  if (t.type === "deposit") return { incoming: true, title: `Deposit · ${t.method_name ?? ""}`, kind: "Deposit" };
  if (t.type === "withdraw") return { incoming: false, title: `Withdraw · ${t.method_name ?? ""}`, kind: "Withdraw" };
  return { incoming, title: t.type, kind: t.type };
}

export function TxRow({ t, me }: { t: Tx; me: string }) {
  const l = txLabel(t, me);
  return (
    <Link to="/receipt/$id" params={{ id: t.id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-3 py-3 hover:bg-accent/60">
      <span className={`grid size-10 place-items-center rounded-full ${l.incoming ? "bg-success/15 text-success" : "bg-primary/15 text-primary-glow"}`}>
        {l.incoming ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-semibold">{l.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{fmtDate(t.created_at)} · {t.tx_ref}</span>
      </span>
      <span className={`font-bold tabular-nums ${l.incoming ? "text-success" : ""}`}>{l.incoming ? "+" : "−"}{taka(t.amount)}</span>
    </Link>
  );
}
