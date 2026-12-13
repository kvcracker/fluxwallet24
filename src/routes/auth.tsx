import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FluxLogo } from "@/components/flux/Logo";
import { PinInput } from "@/components/flux/PinInput";
import { PHONE_RE, PIN_RE, phoneToEmail, pinToPassword } from "@/lib/wallet";
import { useSignedInRedirect } from "@/lib/auth-session";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ mode: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Sign in — Flux Wallet" },
      { name: "description", content: "Sign in or open your Flux Wallet with your mobile number and 6-digit PIN." },
      { property: "og:title", content: "Sign in — Flux Wallet" },
      { property: "og:description", content: "Sign in or open your Flux Wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const userId = useSignedInRedirect();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [signup, setSignup] = useState(search.mode === "signup");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!PHONE_RE.test(phone)) return void toast.error("Enter a valid 11-digit mobile number (01XXXXXXXXX)");
    if (!PIN_RE.test(pin)) return void toast.error("PIN must be 6 digits");
    setBusy(true);
    try {
      if (signup) {
        if (pin !== pin2) throw new Error("PINs do not match");
        if (name.trim().length < 2) throw new Error("Enter your name");
        const { data, error } = await supabase.auth.signUp({
          email: phoneToEmail(phone),
          password: pinToPassword(pin),
          options: { data: { phone, full_name: name.trim() } },
        });
        if (error) throw error;
        if (data.user && data.user.identities?.length === 0) throw new Error("This mobile number is already registered");
        if (!data.session) {
          const { error: e2 } = await supabase.auth.signInWithPassword({ email: phoneToEmail(phone), password: pinToPassword(pin) });
          if (e2) throw e2;
        }
        toast.success("Wallet created!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: phoneToEmail(phone), password: pinToPassword(pin) });
        if (error) throw new Error("Wrong mobile number or PIN");
      }
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      const m = err instanceof Error ? err.message : "Something went wrong";
      toast.error(/already registered/i.test(m) ? "This mobile number is already registered" : m);
    } finally {
      setBusy(false);
    }
  }

  if (userId === undefined || userId) return <main className="grid min-h-screen place-items-center"><FluxLogo /></main>;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6">
      <Link to="/"><FluxLogo /></Link>
      <div className="mt-10">
        <h1 className="text-3xl font-extrabold tracking-tight">{signup ? "Open your wallet" : "Welcome back"}</h1>
        <p className="mt-2 text-muted-foreground">{signup ? "You'll get a unique 10-digit wallet number." : "Sign in with your mobile number and PIN."}</p>
      </div>
      <form onSubmit={submit} className="mt-8 grid gap-5">
        {signup && (
          <div className="grid gap-2">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="h-12 rounded-xl" autoComplete="name" />
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="phone">Mobile number</Label>
          <Input id="phone" inputMode="numeric" placeholder="01XXXXXXXXX" maxLength={11} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className="h-12 rounded-xl font-mono tracking-wider" autoComplete="tel" />
        </div>
        <div className="grid gap-2">
          <Label>{signup ? "Create 6-digit PIN" : "Wallet PIN"}</Label>
          <PinInput value={pin} onChange={setPin} />
        </div>
        {signup && (
          <div className="grid gap-2">
            <Label>Confirm PIN</Label>
            <PinInput value={pin2} onChange={setPin2} />
          </div>
        )}
        <Button type="submit" disabled={busy} size="lg" className="bg-gradient-primary h-12 rounded-2xl text-base shadow-glow">
          {busy ? "Please wait…" : signup ? "Create wallet" : "Sign in"}
        </Button>
      </form>
      <button type="button" onClick={() => setSignup(!signup)} className="mt-6 text-center text-sm text-muted-foreground hover:text-foreground">
        {signup ? "Already have a wallet? Sign in" : "New to Flux? Create a wallet"}
      </button>
    </main>
  );
}
