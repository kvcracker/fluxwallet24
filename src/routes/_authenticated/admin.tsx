import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Users, Wallet, ArrowDownToLine, ArrowUpFromLine, Activity, Trash2, Upload, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/flux/PageHeader";
import { MethodLogo } from "@/components/flux/MethodLogo";
import { StatusBadge } from "@/components/flux/StatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { errMsg, fmtDate, methodsQuery, settingsQuery, taka, type Method } from "@/lib/wallet";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin");
    if (!data?.length) throw redirect({ to: "/dashboard" });
  },
  head: () => ({ meta: [{ title: "Admin — Flux Wallet" }, { name: "description", content: "Flux Wallet Super Admin panel." }, { name: "robots", content: "noindex" }, { property: "og:title", content: "Admin — Flux Wallet" }, { property: "og:description", content: "Admin panel." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <div>
      <PageHeader title="Super Admin" />
      <Tabs defaultValue="overview" className="px-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-2xl bg-secondary p-1">
          {["overview", "requests", "users", "transactions", "methods", "settings", "audit"].map((t) => (
            <TabsTrigger key={t} value={t} className="rounded-xl capitalize">{t}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview"><Overview /></TabsContent>
        <TabsContent value="requests"><Requests /></TabsContent>
        <TabsContent value="users"><UsersTab /></TabsContent>
        <TabsContent value="transactions"><TxTab /></TabsContent>
        <TabsContent value="methods"><MethodsTab /></TabsContent>
        <TabsContent value="settings"><SettingsTab /></TabsContent>
        <TabsContent value="audit"><AuditTab /></TabsContent>
      </Tabs>
    </div>
  );
}

const card = "rounded-3xl border bg-card p-4";

function Overview() {
  const { data } = useQuery({ queryKey: ["admin", "stats"], queryFn: async () => {
    const { data, error } = await supabase.rpc("admin_stats"); if (error) throw error;
    return data as { users: number; total_balance: number; pending_deposits: number; pending_withdrawals: number; tx_today: number };
  } });
  const stats = [
    { icon: Users, label: "Users", v: data?.users ?? "—" },
    { icon: Wallet, label: "Total balances", v: data ? taka(data.total_balance) : "—" },
    { icon: ArrowDownToLine, label: "Pending deposits", v: data?.pending_deposits ?? "—" },
    { icon: ArrowUpFromLine, label: "Pending withdrawals", v: data?.pending_withdrawals ?? "—" },
    { icon: Activity, label: "Transactions (24h)", v: data?.tx_today ?? "—" },
  ];
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      {stats.map((s) => (
        <div key={s.label} className={card}><s.icon className="size-5 text-primary-glow" /><p className="mt-3 text-xl font-extrabold tabular-nums">{s.v}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
      ))}
    </div>
  );
}

function useUserMap() {
  return useQuery({ queryKey: ["admin", "users"], queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }); if (error) throw error; return data;
  } });
}

function Requests() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("pending");
  const { data: users } = useUserMap();
  const { data } = useQuery({ queryKey: ["admin", "requests", filter], queryFn: async () => {
    let q = supabase.from("money_requests").select("*").order("created_at", { ascending: false }).limit(200);
    if (filter !== "all") q = q.eq("status", filter);
    const { data, error } = await q; if (error) throw error; return data;
  } });
  async function review(id: string, approve: boolean) {
    const note = approve ? null : window.prompt("Reason for rejection (optional)") ?? null;
    const { error } = await supabase.rpc("admin_review_request", { _id: id, _approve: approve, ...(note ? { _note: note } : {}) });
    if (error) return void toast.error(errMsg(error));
    toast.success(approve ? "Approved" : "Rejected");
    qc.invalidateQueries({ queryKey: ["admin"] });
  }
  return (
    <div className="mt-4 grid gap-3">
      <div className="flex gap-2">{["pending", "approved", "rejected", "all"].map((f) => <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-sm capitalize ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{f}</button>)}</div>
      {(data ?? []).length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No requests.</p>}
      {(data ?? []).map((r) => {
        const u = users?.find((x) => x.id === r.user_id);
        return (
          <div key={r.id} className={card}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <div className="min-w-0"><p className="font-bold capitalize">{r.kind} · {r.method_name}</p><p className="truncate text-xs text-muted-foreground">{u?.full_name} · {u?.wallet_number} · {fmtDate(r.created_at)}</p></div>
              <div className="text-right"><p className="font-extrabold tabular-nums">{taka(r.amount)}</p><StatusBadge s={r.status} /></div>
            </div>
            <p className="mt-2 break-all text-sm"><span className="text-muted-foreground">Account:</span> {r.account || "—"}{r.reference && <> · <span className="text-muted-foreground">Ref:</span> <span className="font-mono">{r.reference}</span></>}</p>
            {r.admin_note && <p className="mt-1 text-xs text-muted-foreground">Note: {r.admin_note}</p>}
            {r.status === "pending" && (
              <div className="mt-3 grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => review(r.id, false)} className="rounded-xl">Reject</Button><Button onClick={() => review(r.id, true)} className="rounded-xl">Approve</Button></div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function UsersTab() {
  const qc = useQueryClient();
  const { data } = useUserMap();
  const [q, setQ] = useState("");
  const list = (data ?? []).filter((u) => !q || u.wallet_number.includes(q) || u.phone.includes(q) || u.full_name.toLowerCase().includes(q.toLowerCase()));
  async function toggle(id: string, status: string) {
    const { error } = await supabase.rpc("admin_set_user_status", { _user: id, _status: status === "active" ? "frozen" : "active" });
    if (error) return void toast.error(errMsg(error));
    qc.invalidateQueries({ queryKey: ["admin", "users"] });
  }
  return (
    <div className="mt-4 grid gap-3">
      <Input placeholder="Search name, phone or wallet" value={q} onChange={(e) => setQ(e.target.value)} className="h-11 rounded-xl" />
      {list.map((u) => (
        <div key={u.id} className={`${card} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3`}>
          <div className="min-w-0"><p className="truncate font-bold">{u.full_name || "—"} <StatusBadge s={u.status} /></p><p className="truncate font-mono text-xs text-muted-foreground">{u.wallet_number} · {u.phone}</p><p className="text-sm font-semibold tabular-nums">{taka(u.balance)}</p></div>
          <Button size="sm" variant={u.status === "active" ? "outline" : "default"} onClick={() => toggle(u.id, u.status)} className="rounded-xl">{u.status === "active" ? "Freeze" : "Unfreeze"}</Button>
        </div>
      ))}
    </div>
  );
}

function TxTab() {
  const { data } = useQuery({ queryKey: ["admin", "tx"], queryFn: async () => {
    const { data, error } = await supabase.from("transactions").select("*").order("created_at", { ascending: false }).limit(200); if (error) throw error; return data;
  } });
  return (
    <div className="mt-4 rounded-3xl border bg-card p-1">
      {(data ?? []).length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No transactions.</p>}
      {(data ?? []).map((t) => (
        <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-3">
          <div className="min-w-0"><p className="truncate font-semibold capitalize">{t.type} · {t.from_wallet ?? t.method_name} → {t.to_wallet ?? t.method_name}</p><p className="truncate font-mono text-xs text-muted-foreground">{t.tx_ref} · {fmtDate(t.created_at)}</p></div>
          <p className="font-bold tabular-nums">{taka(t.amount)}</p>
        </div>
      ))}
    </div>
  );
}

function MethodsTab() {
  const qc = useQueryClient();
  const { data } = useQuery(methodsQuery());
  const refresh = () => qc.invalidateQueries({ queryKey: ["methods"] });
  async function add() {
    const { error } = await supabase.from("payment_methods").insert({ name: "New method", kind: "both", sort_order: (data?.length ?? 0) + 1 });
    if (error) return void toast.error(errMsg(error));
    refresh();
  }
  return (
    <div className="mt-4 grid gap-3">
      <Button onClick={add} variant="outline" className="rounded-xl"><Plus className="size-4" />Add payment method</Button>
      {(data ?? []).map((m) => <MethodEditor key={m.id} m={m} onChange={refresh} />)}
    </div>
  );
}

function MethodEditor({ m, onChange }: { m: Method; onChange: () => void }) {
  const [f, setF] = useState({ name: m.name, kind: m.kind, account_info: m.account_info, instructions: m.instructions, is_active: m.is_active });
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    const { error } = await supabase.from("payment_methods").update(f).eq("id", m.id);
    setBusy(false);
    if (error) return void toast.error(errMsg(error));
    toast.success("Saved"); onChange();
  }
  async function remove() {
    if (!window.confirm(`Delete ${m.name}?`)) return;
    if (m.logo_url) await supabase.storage.from("payment-logos").remove([m.logo_url]);
    const { error } = await supabase.from("payment_methods").delete().eq("id", m.id);
    if (error) return void toast.error(errMsg(error));
    onChange();
  }
  async function upload(file: File) {
    if (file.size > 2 * 1024 * 1024) return void toast.error("Logo must be under 2 MB");
    const path = `${m.id}/${Date.now()}-${file.name.replace(/[^\w.]/g, "")}`;
    const { error } = await supabase.storage.from("payment-logos").upload(path, file, { contentType: file.type });
    if (error) return void toast.error(errMsg(error));
    if (m.logo_url) await supabase.storage.from("payment-logos").remove([m.logo_url]);
    await supabase.from("payment_methods").update({ logo_url: path }).eq("id", m.id);
    toast.success("Logo updated"); onChange();
  }
  async function removeLogo() {
    if (!m.logo_url) return;
    await supabase.storage.from("payment-logos").remove([m.logo_url]);
    await supabase.from("payment_methods").update({ logo_url: null }).eq("id", m.id);
    onChange();
  }
  return (
    <div className={`${card} grid gap-3`}>
      <div className="flex items-center gap-3">
        <MethodLogo name={f.name} src={m.logoSrc} className="size-12" />
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-secondary px-3 py-2 text-sm"><Upload className="size-4" />{m.logo_url ? "Replace" : "Upload"} logo
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file); }} />
        </label>
        {m.logo_url && <button onClick={removeLogo} className="text-sm text-muted-foreground">Remove</button>}
        <div className="ml-auto flex items-center gap-2"><Label htmlFor={`a-${m.id}`} className="text-xs">Active</Label><Switch id={`a-${m.id}`} checked={f.is_active} onCheckedChange={(v) => setF({ ...f, is_active: v })} /></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-label="Name" className="rounded-xl" />
        <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} aria-label="Used for" className="rounded-xl border bg-background px-3 text-sm">
          <option value="both">Deposit & withdraw</option><option value="deposit">Deposit only</option><option value="withdraw">Withdraw only</option>
        </select>
      </div>
      <Input value={f.account_info} onChange={(e) => setF({ ...f, account_info: e.target.value })} placeholder="Receiving account (shown on deposit)" className="rounded-xl" />
      <Textarea value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} placeholder="Instructions" className="rounded-xl" />
      <div className="flex gap-2"><Button onClick={save} disabled={busy} className="flex-1 rounded-xl">Save</Button><Button variant="outline" onClick={remove} className="rounded-xl" aria-label="Delete"><Trash2 className="size-4" /></Button></div>
    </div>
  );
}

function SettingsTab() {
  const qc = useQueryClient();
  const { data: s } = useQuery(settingsQuery());
  const [f, setF] = useState<Record<string, string | boolean>>({});
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  useEffect(() => { if (s) setF({ announcement: s.announcement, deposits_enabled: s.deposits_enabled, transfers_enabled: s.transfers_enabled, withdrawals_enabled: s.withdrawals_enabled, min_transfer: String(s.min_transfer), max_transfer: String(s.max_transfer), min_deposit: String(s.min_deposit), min_withdraw: String(s.min_withdraw) }); }, [s]);
  async function save() {
    const { error } = await supabase.rpc("admin_update_settings", { _s: f });
    if (error) return void toast.error(errMsg(error));
    toast.success("Settings saved"); qc.invalidateQueries({ queryKey: ["settings"] });
  }
  async function broadcast() {
    if (!title.trim()) return void toast.error("Add a title");
    const { data, error } = await supabase.rpc("admin_broadcast", { _title: title, _body: body });
    if (error) return void toast.error(errMsg(error));
    toast.success(`Sent to ${data} users`); setTitle(""); setBody("");
  }
  const nums: [string, string][] = [["min_transfer", "Min transfer"], ["max_transfer", "Max transfer"], ["min_deposit", "Min deposit"], ["min_withdraw", "Min withdrawal"]];
  const toggles: [string, string][] = [["transfers_enabled", "Transfers"], ["deposits_enabled", "Deposits"], ["withdrawals_enabled", "Withdrawals"]];
  return (
    <div className="mt-4 grid gap-4">
      <div className={`${card} grid gap-3`}>
        <p className="font-bold">Wallet limits</p>
        <div className="grid grid-cols-2 gap-3">{nums.map(([k, l]) => <div key={k} className="grid gap-1"><Label htmlFor={k} className="text-xs">{l} (৳)</Label><Input id={k} inputMode="decimal" value={String(f[k] ?? "")} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="rounded-xl" /></div>)}</div>
        {toggles.map(([k, l]) => <div key={k} className="flex items-center justify-between"><Label htmlFor={k}>{l} enabled</Label><Switch id={k} checked={!!f[k]} onCheckedChange={(v) => setF({ ...f, [k]: v })} /></div>)}
        <div className="grid gap-1"><Label htmlFor="ann">Home screen announcement</Label><Textarea id="ann" value={String(f["announcement"] ?? "")} onChange={(e) => setF({ ...f, announcement: e.target.value })} className="rounded-xl" /></div>
        <Button onClick={save} className="rounded-xl">Save settings</Button>
      </div>
      <div className={`${card} grid gap-3`}>
        <p className="font-bold">Send notification to all users</p>
        <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl" />
        <Textarea placeholder="Message" value={body} onChange={(e) => setBody(e.target.value)} className="rounded-xl" />
        <Button onClick={broadcast} variant="outline" className="rounded-xl">Send</Button>
      </div>
    </div>
  );
}

function AuditTab() {
  const { data } = useQuery({ queryKey: ["admin", "audit"], queryFn: async () => {
    const { data, error } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200); if (error) throw error; return data;
  } });
  return (
    <div className="mt-4 rounded-3xl border bg-card p-1">
      {(data ?? []).map((a) => (
        <div key={a.id} className="px-3 py-2.5">
          <p className="font-mono text-sm font-semibold">{a.action} {a.target && <span className="text-muted-foreground">· {a.target}</span>}</p>
          <p className="truncate text-xs text-muted-foreground">{fmtDate(a.created_at)} · {JSON.stringify(a.details)}</p>
        </div>
      ))}
    </div>
  );
}
