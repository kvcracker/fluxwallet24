import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getPaymentLogoUrls } from "@/lib/payment-logos.functions";

export const PHONE_RE = /^01\d{9}$/;
export const PIN_RE = /^\d{6}$/;

/** Accounts sign in with a synthetic email derived from the 11-digit phone number. */
export const phoneToEmail = (phone: string) => `${phone}@wallet.fluxpay.app`;
/** The 6-digit PIN is the account password; the DB verifies it with the same prefix. */
export const pinToPassword = (pin: string) => `FXW-${pin}`;

export const taka = (n: number | string | null | undefined) =>
  `৳${Number(n ?? 0).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const fmtDate = (d: string) =>
  new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const groupWallet = (w: string) => w.replace(/(\d{4})(\d{3})(\d{3})/, "$1 $2 $3");

export function errMsg(e: unknown) {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Something went wrong";
}

export const profileQuery = () =>
  queryOptions({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not signed in");
      const [{ data: p, error }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", u.user.id).single(),
        supabase.from("user_roles").select("role").eq("user_id", u.user.id),
      ]);
      if (error) throw error;
      return { ...p, isAdmin: (roles ?? []).some((r) => r.role === "admin") };
    },
  });

export const useProfile = () => useQuery(profileQuery());

export const settingsQuery = () =>
  queryOptions({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("wallet_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      return data;
    },
  });

export const methodsQuery = () =>
  queryOptions({
    queryKey: ["methods"],
    refetchInterval: 240_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("payment_methods").select("*").order("sort_order");
      if (error) throw error;
      const paths = data.map((m) => m.logo_url).filter((x): x is string => !!x);
      const urls: Record<string, string> = {};
      if (paths.length) {
        const signed = await getPaymentLogoUrls({ data: { methodIds: data.filter((m) => m.logo_url).map((m) => m.id) } });
        for (const s of signed) urls[s.path] = s.signedUrl;
      }
      return data.map((m) => ({ ...m, logoSrc: m.logo_url ? (urls[m.logo_url] ?? null) : null }));
    },
  });

export type Method = Awaited<ReturnType<NonNullable<ReturnType<typeof methodsQuery>["queryFn"]>>>[number];

export const txQuery = (limit = 50) =>
  queryOptions({
    queryKey: ["transactions", limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transactions")
        .select("id,tx_ref,type,from_user,to_user,from_wallet,to_wallet,amount,status,note,method_name,created_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });

export const requestsQuery = () =>
  queryOptions({
    queryKey: ["requests"],
    queryFn: async () => {
      const { data, error } = await supabase.from("money_requests").select("*").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

export const notificationsQuery = () =>
  queryOptions({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
