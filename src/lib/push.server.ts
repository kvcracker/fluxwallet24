import { pushPayload, classifyPushError } from "./push-payload";

export async function dispatchNotification(notificationId: string) {
  const key = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["FIREBASE_MESSAGING_API_KEY"];
  if (!key || !connectionKey) throw new Error("Push service is not configured");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: deliveries, error } = await supabaseAdmin.rpc("claim_notification_push", { _notification_id: notificationId });
  if (error) throw new Error("Unable to claim push delivery");
  let sent = 0;
  // Sequential sends bound outbound calls independently of the number of devices.
  for (const delivery of deliveries ?? []) {
    const payload = pushPayload({ token: delivery.token, origin: delivery.origin, notificationId, title: delivery.title, body: delivery.body, txId: delivery.tx_id });
    let status: "sent" | "failed" = "failed";
    let errorCode: string | null = "NETWORK_ERROR";
    let stale = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch("https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
          body: JSON.stringify(payload), signal: AbortSignal.timeout(8000),
        });
        if (response.ok) { status = "sent"; errorCode = null; sent++; break; }
        const body = await response.text();
        const kind = classifyPushError(response.status, body);
        // Provider bodies can echo tokens; log only safe status classifications.
        console.error(`Firebase push failed [${response.status}]: ${kind}`);
        errorCode = `FCM_${response.status}_${kind}`;
        stale = kind === "stale";
        if (kind !== "retry" || attempt === 2) break;
      } catch {
        // An ambiguous transport failure might already have sent the message. Do not resend it here.
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 300 * 2 ** attempt));
    }
    if (stale) {
      const { error: deletionError } = await supabaseAdmin.from("push_devices").delete().eq("id", delivery.device_id).eq("token", delivery.token);
      if (deletionError) throw new Error("Unable to remove expired push registration");
    } else {
      const { error: updateError } = await supabaseAdmin.from("push_deliveries").update({ status, error_code: errorCode, sent_at: status === "sent" ? new Date().toISOString() : null })
        .eq("notification_id", notificationId).eq("device_id", delivery.device_id);
      if (updateError) throw new Error("Unable to record push delivery");
    }
  }
  return { sent };
}