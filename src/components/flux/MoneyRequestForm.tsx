import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MethodLogo } from "@/components/flux/MethodLogo";
import { PinInput } from "@/components/flux/PinInput";
import { StatusBadge } from "@/components/flux/StatusBadge";
import { DepositAccount } from "@/components/flux/DepositAccount";
import { errMsg, fmtDate, methodsQuery, requestsQuery, settingsQuery, taka, useProfile } from "@/lib/wallet";

export function MoneyRequestForm({ kind }: { kind: "deposit" | "withdraw" }) {
  const qc = useQueryClient();
  const { data: p } = useProfile();
  const { data: s } = useQuery(settingsQuery());
  const { data: methods } = useQuery(methodsQuery());
  const { data: reqs } = useQuery(requestsQuery());
  const [methodId, setMethodId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [reference, setReference] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const list = (methods ?? []).filter((m) => m.is_active && (m.kind === "both" || m.kind === kind));
  const m = list.find((x) => x.id === methodId);
  const enabled = kind === "deposit" ? s?.deposits_enabled : s?.withdrawals_enabled;
  const min = kind === "deposit" ? s?.min_deposit : s?.min_withdraw;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!m) return void toast.error("Choose a method");
    setBusy(true);
    const res = kind === "deposit"
      ? await supabase.rpc("request_deposit", { _method: m.id, _amount: Number(amount), _account: account, _reference: reference })
      : await supabase.rpc("request_withdraw", { _method: m.id, _amount: Number(amount), _account: account, _pin: pin });
    setBusy(false);
    if (res.error) { setPin(""); return void toast.error(errMsg(res.error)); }
    toast.success(kind === "deposit" ? "Deposit submitted for approval" : "Withdrawal submitted — funds on hold");
    setAmount(""); setAccount(""); setReference(""); setPin("");
    for (const k of ["requests", "profile", "notifications"]) qc.invalidateQueries({ queryKey: [k] });
  }

  const mine = (reqs ?? []).filter((r) => r.kind === kind).slice(0, 5);

  return (
    <div className="px-4">
      {enabled === false && <p className="mb-4 rounded-2xl bg-destructive/15 p-3 text-sm">{kind === "deposit" ? "Deposits" : "Withdrawals"} are temporarily disabled.</p>}
      {kind === "withdraw" && <p className="mb-4 text-sm text-muted-foreground">Available {taka(p?.balance)}</p>}
      <p className="mb-3 text-sm font-semibold">Choose method</p>
      <div className="grid grid-cols-3 gap-3">
        {list.map((x) => (
          <button key={x.id} type="button" onClick={() => setMethodId(x.id)} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-medium ${methodId === x.id ? "border-primary bg-primary/10" : "bg-card"}`}>
            <MethodLogo name={x.name} src={x.logoSrc} />{x.name}
          </button>
        ))}
      </div>
      {m && (
        <form onSubmit={submit} className="mt-6 grid gap-4">
          {kind === "deposit" && m.account_info && <DepositAccount key={`${m.id}:${m.account_info}`} account={m.account_info} />}
          {m.instructions && (
            <div className="flex gap-3 rounded-2xl border bg-accent/40 p-3 text-sm">
              <Info className="size-5 shrink-0 text-primary-glow" />
              <p className="min-w-0 break-words text-muted-foreground">{m.instructions}</p>
            </div>
          )}
          <div className="grid gap-2"><Label htmlFor="amt">Amount (৳){min ? ` · min ${taka(min)}` : ""}</Label>
            <Input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} className="h-14 rounded-2xl text-2xl font-bold" /></div>
          <div className="grid gap-2"><Label htmlFor="acc">{kind === "deposit" ? `Your ${m.name} account (sender)` : `Your ${m.name} account details`}</Label>
            <Input id="acc" value={account} onChange={(e) => setAccount(e.target.value)} className="h-12 rounded-2xl" /></div>
          {kind === "deposit" ? (
            <div className="grid gap-2"><Label htmlFor="ref">Transaction ID / reference</Label>
              <Input id="ref" value={reference} onChange={(e) => setReference(e.target.value)} className="h-12 rounded-2xl font-mono" /></div>
          ) : (
            <div className="grid justify-items-center gap-2"><Label>Confirm with Wallet PIN</Label><PinInput value={pin} onChange={setPin} /></div>
          )}
          <Button type="submit" disabled={busy || enabled === false} size="lg" className="bg-gradient-primary h-12 rounded-2xl">{busy ? "Submitting…" : kind === "deposit" ? "Submit deposit" : "Request withdrawal"}</Button>
        </form>
      )}
      {mine.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 font-bold">Recent requests</h2>
          <div className="rounded-3xl border bg-card p-1">
            {mine.map((r) => (
              <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-3">
                <div className="min-w-0"><p className="truncate font-semibold">{r.method_name}</p><p className="truncate text-xs text-muted-foreground">{fmtDate(r.created_at)}</p></div>
                <div className="text-right"><p className="font-bold tabular-nums">{taka(r.amount)}</p><StatusBadge s={r.status} /></div>
              </div>
            ))}
          </div>
        </section>
      )}
      <p className="mt-6 text-center text-xs text-muted-foreground">Test mode: requests are reviewed manually by an admin. No real payment provider is connected yet.</p>
    </div>
  );
}
