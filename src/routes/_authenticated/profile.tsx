import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { LogOut, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/flux/PageHeader";
import { PinInput } from "@/components/flux/PinInput";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { errMsg, fmtDate, groupWallet, phoneToEmail, pinToPassword, useProfile } from "@/lib/wallet";
import { useServerFn } from "@tanstack/react-start";
import { unregisterPushDevice } from "@/lib/push.functions";
import { currentPushToken, removeWebPush } from "@/lib/web-push";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — Flux Wallet" }, { name: "description", content: "Your Flux Wallet profile and security." }, { property: "og:title", content: "Profile — Flux Wallet" }, { property: "og:description", content: "Profile and security." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: p } = useProfile();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const unregister = useServerFn(unregisterPushDevice);
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [busy, setBusy] = useState(false);

  async function changePin() {
    if (!p || oldPin.length !== 6 || newPin.length !== 6) return void toast.error("Enter both 6-digit PINs");
    setBusy(true);
    try {
      const { error: e1 } = await supabase.auth.signInWithPassword({ email: phoneToEmail(p.phone), password: pinToPassword(oldPin) });
      if (e1) throw new Error("Current PIN is incorrect");
      const { error } = await supabase.auth.updateUser({ password: pinToPassword(newPin) });
      if (error) throw error;
      toast.success("PIN updated");
      setOldPin(""); setNewPin("");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  }

  async function signOut() {
    try {
      const token = await currentPushToken();
      if (token) await unregister({ data: { token } });
      await removeWebPush();
    } catch {
      toast.error("Could not safely disconnect phone alerts. Please retry before signing out.");
      return;
    }
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div>
      <PageHeader title="Profile" />
      <div className="grid gap-4 px-4">
        <div className="rounded-3xl border bg-card p-5">
          <p className="text-xl font-bold">{p?.full_name || "Flux user"}</p>
          <dl className="mt-4 grid gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Wallet number</dt><dd className="font-mono">{p ? groupWallet(p.wallet_number) : "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Mobile</dt><dd className="font-mono">{p?.phone}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Member since</dt><dd>{p ? fmtDate(p.created_at) : ""}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Role</dt><dd>{p?.isAdmin ? "Super Admin" : "User"}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">Your mobile number is never shown to people you transact with.</p>
        </div>
        <div className="grid gap-4 rounded-3xl border bg-card p-5">
          <p className="flex items-center gap-2 font-bold"><KeyRound className="size-4 text-primary-glow" />Change Wallet PIN</p>
          <div className="grid gap-2"><Label>Current PIN</Label><PinInput value={oldPin} onChange={setOldPin} /></div>
          <div className="grid gap-2"><Label>New PIN</Label><PinInput value={newPin} onChange={setNewPin} /></div>
          <Button onClick={changePin} disabled={busy} className="rounded-xl">Update PIN</Button>
        </div>
        <Button variant="outline" onClick={signOut} className="h-12 rounded-2xl"><LogOut className="size-4" />Sign out</Button>
      </div>
    </div>
  );
}
