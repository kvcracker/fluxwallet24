import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/flux/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { txLabel } from "@/components/flux/TxRow";
import { taka, useProfile } from "@/lib/wallet";

export const Route = createFileRoute("/_authenticated/receipt/$id")({
  head: () => ({ meta: [{ title: "Receipt — Flux Wallet" }, { name: "description", content: "Transaction receipt." }, { name: "robots", content: "noindex" }, { property: "og:title", content: "Receipt — Flux Wallet" }, { property: "og:description", content: "Transaction receipt." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Receipt,
});

function Receipt() {
  const { id } = Route.useParams();
  const { data: p } = useProfile();
  const { data: t, isLoading } = useQuery({
    queryKey: ["tx", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("transactions").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (isLoading) return <div className="p-4"><Skeleton className="h-80 rounded-3xl" /></div>;
  if (!t) return <div><PageHeader title="Receipt" /><p className="p-6 text-center text-muted-foreground">Transaction not found.</p></div>;
  const l = txLabel(t, p?.id ?? "");
  const d = new Date(t.created_at);
  const rows: [string, string][] = [
    ["Type", l.kind],
    ...(t.from_wallet ? [["From wallet", t.from_wallet] as [string, string]] : []),
    ...(t.to_wallet ? [["To wallet", t.to_wallet] as [string, string]] : []),
    ...(t.method_name ? [["Method", t.method_name] as [string, string]] : []),
    ["Fee", taka(0)],
    ["Date", d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })],
    ["Time", d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })],
    ["Transaction ID", t.tx_ref],
    ...(t.note ? [["Reference", t.note] as [string, string]] : []),
  ];
  const text = `Flux Wallet receipt\n${l.kind} ${taka(t.amount)}\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`;
  return (
    <div>
      <PageHeader title="Receipt" />
      <div className="px-4">
        <div className="rounded-3xl border bg-card p-6 text-center">
          <CheckCircle2 className="mx-auto size-14 text-success" />
          <p className="mt-3 text-sm text-muted-foreground">{l.kind} successfully</p>
          <p className="mt-1 text-4xl font-extrabold tabular-nums">{taka(t.amount)}</p>
          <dl className="mt-6 grid gap-3 border-t border-dashed pt-5 text-left text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4"><dt className="text-muted-foreground">{k}</dt><dd className="truncate text-right font-mono font-medium">{v}</dd></div>
            ))}
          </dl>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-12 rounded-2xl" onClick={async () => { try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast.success("Receipt copied"); } } catch { /* cancelled */ } }}><Share2 className="size-4" />Share</Button>
          <Button asChild className="bg-gradient-primary h-12 rounded-2xl"><Link to="/dashboard">Done</Link></Button>
        </div>
      </div>
    </div>
  );
}
