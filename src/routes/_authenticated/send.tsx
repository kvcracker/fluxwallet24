import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { UserRound, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/flux/PageHeader";
import { PinInput } from "@/components/flux/PinInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errMsg, groupWallet, settingsQuery, taka, useProfile } from "@/lib/wallet";

export const Route = createFileRoute("/_authenticated/send")({
  head: () => ({ meta: [{ title: "Send money — Flux Wallet" }, { name: "description", content: "Send money to any Flux Wallet with zero fees." }, { property: "og:title", content: "Send money — Flux Wallet" }, { property: "og:description", content: "Zero-fee transfers." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SendPage,
});

function SendPage() {
  const { data: p } = useProfile();
  const { data: s } = useQuery(settingsQuery());
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [wallet, setWallet] = useState("");
  const [rcpt, setRcpt] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const idem = useRef<string>(crypto.randomUUID());

  async function findRecipient() {
    if (!/^\d{10}$/.test(wallet)) return void toast.error("Wallet number must be 10 digits");
    if (wallet === p?.wallet_number) return void toast.error("You cannot send money to yourself");
    setBusy(true);
    const { data, error } = await supabase.rpc("lookup_wallet", { _wallet: wallet });
    setBusy(false);
    if (error || !data?.[0]) return void toast.error("Wallet not found");
    setRcpt(data[0].display_name);
    setStep(2);
  }

  function review() {
    const a = Number(amount);
    if (!a || a <= 0) return void toast.error("Enter an amount");
    if (s && (a < Number(s.min_transfer) || a > Number(s.max_transfer))) return void toast.error(`Amount must be between ${taka(s.min_transfer)} and ${taka(s.max_transfer)}`);
    if (p && a > Number(p.balance)) return void toast.error("Insufficient balance");
    setStep(3);
  }

  async function confirm() {
    if (pin.length !== 6) return void toast.error("Enter your 6-digit PIN");
    setBusy(true);
    const { data, error } = await supabase.rpc("send_money", { _to_wallet: wallet, _amount: Number(amount), _pin: pin, _idem: idem.current, _note: note });
    setBusy(false);
    if (error) { setPin(""); return void toast.error(errMsg(error)); }
    const r = data as { id: string };
    for (const k of ["profile", "transactions", "notifications"]) qc.invalidateQueries({ queryKey: [k] });
    navigate({ to: "/receipt/$id", params: { id: r.id }, replace: true });
  }

  return (
    <div>
      <PageHeader title="Send money" />
      <div className="px-4">
        <p className="mb-4 text-sm text-muted-foreground">Balance {taka(p?.balance)} · <span className="text-success">0 fee</span></p>
        {step === 1 && (
          <div className="grid gap-4">
            <Label htmlFor="w">Recipient wallet number</Label>
            <Input id="w" inputMode="numeric" maxLength={10} placeholder="10-digit wallet number" value={wallet} onChange={(e) => setWallet(e.target.value.replace(/\D/g, ""))} className="h-14 rounded-2xl font-mono text-lg tracking-widest" autoFocus />
            <Button onClick={findRecipient} disabled={busy} size="lg" className="bg-gradient-primary h-12 rounded-2xl">Continue</Button>
          </div>
        )}
        {step >= 2 && (
          <div className="mb-5 flex items-center gap-3 rounded-2xl border bg-card p-4">
            <span className="grid size-11 place-items-center rounded-full bg-accent"><UserRound className="size-5 text-primary-glow" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{rcpt}</p>
              <p className="font-mono text-sm text-muted-foreground">{groupWallet(wallet)}</p>
            </div>
            <button className="text-sm text-primary-glow" onClick={() => { setStep(1); setPin(""); }}>Change</button>
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-4">
            <Label htmlFor="amt">Amount (৳)</Label>
            <Input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="0.00" className="h-16 rounded-2xl text-3xl font-bold" autoFocus />
            <Label htmlFor="note">Reference (optional)</Label>
            <Input id="note" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} className="h-12 rounded-2xl" />
            <Button onClick={review} size="lg" className="bg-gradient-primary h-12 rounded-2xl">Review</Button>
          </div>
        )}
        {step === 3 && (
          <div className="grid gap-5">
            <div className="rounded-2xl border bg-card p-4 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-bold">{taka(amount)}</span></div>
              <div className="mt-2 flex justify-between"><span className="text-muted-foreground">Fee</span><span className="text-success">{taka(0)}</span></div>
              <div className="mt-2 flex justify-between border-t pt-2"><span className="text-muted-foreground">Total</span><span className="font-bold">{taka(amount)}</span></div>
            </div>
            <div className="grid justify-items-center gap-3">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-primary-glow" />Enter your Wallet PIN to confirm</p>
              <PinInput value={pin} onChange={setPin} autoFocus />
            </div>
            <Button onClick={confirm} disabled={busy || pin.length !== 6} size="lg" className="bg-gradient-primary h-12 rounded-2xl shadow-glow">{busy ? "Sending…" : `Send ${taka(amount)}`}</Button>
          </div>
        )}
      </div>
    </div>
  );
}
