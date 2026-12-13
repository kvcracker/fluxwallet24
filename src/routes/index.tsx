import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Zap, BellRing, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FluxLogo } from "@/components/flux/Logo";
import { useSignedInRedirect } from "@/lib/auth-session";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Flux Wallet — Zero-fee digital wallet" },
      { name: "description", content: "Send money to any 10-digit Flux Wallet number with zero fees. PIN-protected, instant alerts, easy deposits and withdrawals." },
      { property: "og:title", content: "Flux Wallet — Zero-fee digital wallet" },
      { property: "og:description", content: "Send money instantly with zero fees and PIN-protected security." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: Zap, title: "Zero transfer fees", text: "Send any amount to another wallet — always free." },
  { icon: ShieldCheck, title: "PIN-protected", text: "Every payment is confirmed with your 6-digit PIN." },
  { icon: BellRing, title: "Instant alerts", text: "Know the moment money arrives or leaves." },
  { icon: Wallet, title: "Easy top-ups", text: "Deposit and withdraw with bKash, Nagad, Rocket and more." },
];

function Index() {
  const userId = useSignedInRedirect();
  if (userId === undefined || userId) return <main className="grid min-h-screen place-items-center"><FluxLogo /></main>;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <FluxLogo />
        <Button asChild variant="ghost" size="sm"><Link to="/auth">Sign in</Link></Button>
      </header>
      <section className="mt-12">
        <div className="bg-gradient-card shadow-glow relative overflow-hidden rounded-3xl border p-6">
          <p className="text-sm text-muted-foreground">Available balance</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">৳24,580.00</p>
          <p className="mt-6 font-mono text-sm tracking-widest text-muted-foreground">4821 093 517</p>
          <div className="bg-gradient-primary absolute -right-10 -top-10 size-40 rounded-full opacity-30 blur-2xl" />
        </div>
        <h1 className="mt-10 text-4xl font-extrabold leading-tight tracking-tight">Money that moves at the speed of <span className="text-primary-glow">flux</span>.</h1>
        <p className="mt-3 text-muted-foreground">Open a wallet with your mobile number in under a minute. Send money free, get instant receipts.</p>
        <div className="mt-6 grid gap-3">
          <Button asChild size="lg" className="bg-gradient-primary h-12 rounded-2xl text-base shadow-glow"><Link to="/auth" search={{ mode: "signup" }}>Create free wallet</Link></Button>
          <Button asChild size="lg" variant="outline" className="h-12 rounded-2xl text-base"><Link to="/auth">I already have a wallet</Link></Button>
        </div>
      </section>
      <section className="mt-12 grid grid-cols-2 gap-3">
        {features.map((f) => (
          <div key={f.title} className="rounded-2xl border bg-card p-4">
            <f.icon className="size-5 text-primary-glow" />
            <h2 className="mt-3 text-sm font-bold">{f.title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>
      <footer className="mt-auto pt-10 text-center text-xs text-muted-foreground">Test mode · Real-money payments activate only through licensed providers.</footer>
    </main>
  );
}
