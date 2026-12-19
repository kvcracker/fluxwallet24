import { createServerFn } from "@tanstack/react-start";
import { getRequestUrl, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const tokenSchema = z.object({ token: z.string().min(20).max(4096) });

export const preparePushTransport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    setResponseHeader("Cache-Control", "no-store");
    // The dispatch service remains on Lovable when the website moves to Vercel.
    // Vercel registration uses owner-bound database RPCs, without an admin key.
    if (!process.env["FIREBASE_MESSAGING_API_KEY"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) return { prepared: false };
    const secret = process.env["LOVABLE_CRON_SECRET"];
    if (!secret) throw new Error("Push delivery authentication is not configured");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Pin to the immutable Cloud production origin, never a preview or caller URL.
    const { error: configError } = await supabaseAdmin.from("push_dispatch_config").upsert({ id: 1, callback_url: "https://project--c673b703-27ad-4d96-9e1b-40c33913fed9.lovable.app/api/public/push/dispatch", bearer_secret: secret });
    if (configError) throw new Error("Unable to configure push delivery");
    return { prepared: true };
  });

export const registerPushDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tokenSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("register_wallet_push", { _token: data.token, _origin: getRequestUrl().origin });
    if (error) throw new Error("Unable to register this device");
    return { registered: true };
  });

export const unregisterPushDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tokenSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("unregister_wallet_push", { _token: data.token });
    if (error) throw new Error("Unable to turn off push notifications");
    return { removed: true };
  });

export const sendPushTest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tokenSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("test_wallet_push", { _token: data.token });
    if (error) throw new Error("Enable notifications on this device first");
    return { queued: true };
  });