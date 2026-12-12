import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Info, BellRing } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/flux/PageHeader";
import { Button } from "@/components/ui/button";
import { fmtDate, notificationsQuery, useProfile } from "@/lib/wallet";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({ meta: [{ title: "Notifications — Flux Wallet" }, { name: "description", content: "Your Flux Wallet alerts." }, { property: "og:title", content: "Notifications — Flux Wallet" }, { property: "og:description", content: "Wallet alerts." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const qc = useQueryClient();
  const { data: p } = useProfile();
  const { data: notes } = useQuery(notificationsQuery());
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => { setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission); }, []);

  useEffect(() => {
    if (!p || !(notes ?? []).some((n) => !n.read)) return;
    supabase.from("notifications").update({ read: true }).eq("user_id", p.id).eq("read", false)
      .then(() => qc.invalidateQueries({ queryKey: ["notifications"] }));
  }, [notes, p, qc]);

  async function enablePush() {
    if (typeof Notification === "undefined") return void toast.error("This browser doesn't support notifications");
    const r = await Notification.requestPermission();
    setPerm(r);
    if (r === "granted") toast.success("Browser notifications on");
  }

  return (
    <div>
      <PageHeader title="Notifications" />
      <div className="px-4">
        {perm !== "granted" && perm !== "unsupported" && (
          <div className="mb-4 flex items-center gap-3 rounded-2xl border bg-accent/40 p-3">
            <BellRing className="size-5 shrink-0 text-primary-glow" />
            <p className="min-w-0 flex-1 text-sm">Get browser alerts for money sent and received.</p>
            <Button size="sm" onClick={enablePush} className="rounded-xl">Enable</Button>
          </div>
        )}
        <div className="rounded-3xl border bg-card p-1">
          {(notes ?? []).length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">No notifications yet.</p> :
            (notes ?? []).map((n) => {
              const Icon = n.kind === "received" ? ArrowDownLeft : n.kind === "sent" ? ArrowUpRight : Info;
              const body = (
                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 px-3 py-3">
                  <span className={`grid size-10 place-items-center rounded-full ${n.kind === "received" ? "bg-success/15 text-success" : "bg-primary/15 text-primary-glow"}`}><Icon className="size-5" /></span>
                  <div className="min-w-0"><p className="font-semibold">{n.title}{!n.read && <span className="ml-2 inline-block size-2 rounded-full bg-primary-glow" />}</p><p className="text-sm text-muted-foreground">{n.body}</p><p className="mt-1 text-xs text-muted-foreground">{fmtDate(n.created_at)}</p></div>
                </div>
              );
              return n.tx_id ? <Link key={n.id} to="/receipt/$id" params={{ id: n.tx_id }} className="block rounded-2xl hover:bg-accent/60">{body}</Link> : <div key={n.id}>{body}</div>;
            })}
        </div>
      </div>
    </div>
  );
}
