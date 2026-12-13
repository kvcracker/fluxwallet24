import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getPaymentLogoUrls = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ methodIds: z.array(z.uuid()).max(100) }))
  .handler(async ({ data, context }) => {
    if (!data.methodIds.length) return [];
    // Authorize through the caller's visibility, never through supplied paths.
    const { data: methods, error } = await context.supabase
      .from("payment_methods").select("id, logo_url")
      .in("id", data.methodIds).limit(100);
    if (error) throw new Error("Unable to load payment logos");
    const paths = [...new Set((methods ?? []).flatMap((m) => m.logo_url ? [m.logo_url] : []))];
    if (!paths.length) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error: signingError } = await supabaseAdmin.storage
      .from("payment-logos").createSignedUrls(paths, 300);
    if (signingError) throw new Error("Unable to load payment logos");
    return (signed ?? []).flatMap((s) => s.path && s.signedUrl ? [{ path: s.path, signedUrl: s.signedUrl }] : []);
  });