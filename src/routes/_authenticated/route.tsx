import { createFileRoute, Outlet, redirect, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Send, History, Bell, User, Shield } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/lib/wallet";
import { useServerFn } from "@tanstack/react-start";
import { registerPushDevice } from "@/lib/push.functions";
import { currentPushToken } from "@/lib/web-push";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { userId: data.user.id };
  },
  component: Layout,
});

function useLiveNotifications(userId: string) {
  const qc = useQueryClient();
  const seen = useRef(new Set<string>());
  useEffect(() => {
    const channel = supabase
      .channel(`notif-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (payload) => {
        const n = payload.new as { id: string; title: string; body: string };
        if (seen.current.has(n.id)) return;
        seen.current.add(n.id);
        toast(n.title, { description: n.body });
        for (const k of ["notifications", "profile", "transactions", "requests"]) qc.invalidateQueries({ queryKey: [k] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId, qc]);
}

function Layout() {
  const { userId } = Route.useRouteContext();
  const register = useServerFn(registerPushDevice);
  useEffect(() => {
    let active = true;
    void currentPushToken().then(async (token) => {
      if (token && active) await register({ data: { token } });
    }).catch(() => { /* Users can retry from Alerts without disrupting their wallet. */ });
    return () => { active = false; };
  }, [userId, register]);
  useLiveNotifications(userId);
  const { data: p } = useProfile();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const items = [
    { to: "/dashboard", label: "Home", icon: Home },
    { to: "/send", label: "Send", icon: Send },
    { to: "/history", label: "History", icon: History },
    { to: "/notifications", label: "Alerts", icon: Bell },
    { to: "/profile", label: "Profile", icon: User },
  ] as const;
  return (
    <div className="mx-auto min-h-screen max-w-md pb-28 lg:max-w-2xl">
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/90 backdrop-blur-xl" aria-label="Main">
        <div className="mx-auto grid max-w-md grid-flow-col auto-cols-fr px-2 py-2 lg:max-w-2xl">
          {items.map((i) => {
            const active = path.startsWith(i.to);
            return (
              <Link key={i.to} to={i.to} className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium ${active ? "text-primary-glow" : "text-muted-foreground"}`}>
                <i.icon className="size-5" />{i.label}
              </Link>
            );
          })}
          {p?.isAdmin && (
            <Link to="/admin" className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium ${path.startsWith("/admin") ? "text-primary-glow" : "text-muted-foreground"}`}>
              <Shield className="size-5" />Admin
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
