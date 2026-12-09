import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Send, ArrowDownToLine, ArrowUpFromLine, History, Eye, EyeOff, Copy, Bell, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { FluxLogo } from "@/components/flux/Logo";
import { TxRow } from "@/components/flux/TxRow";
import { Skeleton } from "@/components/ui/skeleton";
import { groupWallet, notificationsQuery, settingsQuery, taka, txQuery, useProfile } from "@/lib/wallet";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Wallet — Flux Wallet" }, { name: "description", content: "Your Flux Wallet balance and recent activity." }, { property: "og:title", content: "Wallet — Flux Wallet" }, { property: "og:description", content: "Your Flux Wallet balance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: p } = useProfile();
  const { data: txs } = useQuery(txQuery(6));
  const { data: notes } = useQuery(notificationsQuery());
  const { data: s } = useQuery(settingsQuery());
  const [show, setShow] = useState(true);
  const unread = (notes ?? []).filter((n) => !n.read).length;
  const actions = [
    { to: "/send", label: "Send", icon: Send },
    { to: "/deposit", label: "Deposit", icon: ArrowDownToLine },
    { to: "/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
    { to: "/history", label: "History", icon: History },
  ] as const;
  return (
    <div className="px-4">
      <header className="flex items-center justify-between py-4">
        <FluxLogo />
        <Link to="/notifications" className="relative grid size-10 place-items-center rounded-full bg-secondary" aria-label="Notifications">
          <Bell className="size-5" />
          {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold">{unread}</span>}
        </Link>
      </header>
      <p className="text-muted-foreground">Hi{p?.full_name ? `, ${p.full_name.split(" ")[0]}` : ""} 👋</p>
      <section className="bg-gradient-card shadow-glow relative mt-3 overflow-hidden rounded-3xl border p-5">
        <div className="bg-gradient-primary absolute -right-12 -top-12 size-44 rounded-full opacity-30 blur-2xl" />
        <div className="relative flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Available balance</p>
          <button onClick={() => setShow(!show)} aria-label={show ? "Hide balance" : "Show balance"} className="text-muted-foreground">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
        </div>
        <p className="relative mt-1 text-4xl font-extrabold tracking-tight tabular-nums">{p ? (show ? taka(p.balance) : "৳ ••••••") : <Skeleton className="h-10 w-48" />}</p>
        <div className="relative mt-6 flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Wallet number</p>
            <p className="font-mono text-lg tracking-widest">{p ? groupWallet(p.wallet_number) : "—"}</p>
          </div>
          {p && (
            <button onClick={() => { navigator.clipboard.writeText(p.wallet_number); toast.success("Wallet number copied"); }} className="flex items-center gap-1 rounded-full bg-background/40 px-3 py-1.5 text-xs">
              <Copy className="size-3.5" /> Copy
            </button>
          )}
        </div>
        {p?.status === "frozen" && <p className="relative mt-4 rounded-xl bg-destructive/20 px-3 py-2 text-sm">Your wallet is frozen. Contact support.</p>}
      </section>
      {s?.announcement && (
        <div className="mt-4 flex gap-3 rounded-2xl border bg-accent/50 p-3 text-sm"><Megaphone className="size-5 shrink-0 text-primary-glow" />{s.announcement}</div>
      )}
      <section className="mt-6 grid grid-cols-4 gap-3">
        {actions.map((a) => (
          <Link key={a.to} to={a.to} className="flex flex-col items-center gap-2 text-xs font-medium">
            <span className="grid size-14 place-items-center rounded-2xl border bg-card text-primary-glow"><a.icon className="size-6" /></span>{a.label}
          </Link>
        ))}
      </section>
      <section className="mt-8">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-bold">Recent activity</h2>
          <Link to="/history" className="text-sm text-primary-glow">See all</Link>
        </div>
        <div className="mt-2 rounded-3xl border bg-card p-1">
          {!txs ? <Skeleton className="m-3 h-12" /> : txs.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No transactions yet. Deposit money to get started.</p>
          ) : txs.map((t) => <TxRow key={t.id} t={t} me={p?.id ?? ""} />)}
        </div>
      </section>
    </div>
  );
}
