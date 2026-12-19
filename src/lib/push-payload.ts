export function pushPayload(input: { token: string; origin: string; notificationId: string; title: string; body: string; txId: string | null }) {
  const path = input.txId ? `/receipt/${input.txId}` : "/notifications";
  return {
    message: {
      token: input.token,
      notification: { title: "Flux Wallet", body: `${input.title} · ${input.body}` },
      webpush: {
        headers: { Urgency: "high", TTL: "3600" },
        notification: { icon: `${input.origin}/favicon.png`, badge: `${input.origin}/favicon.png`, tag: `flux-${input.notificationId}` },
        fcm_options: { link: `${input.origin}${path}` },
      },
      data: { path, notificationId: input.notificationId },
    },
  };
}

export function classifyPushError(status: number, body: string): "stale" | "retry" | "failed" {
  if (body.includes('"UNREGISTERED"')) return "stale";
  // INVALID_ARGUMENT also describes malformed payloads: never remove all devices for it.
  if (status === 429 || status >= 500) return "retry";
  return "failed";
}