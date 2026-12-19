import { describe, expect, it } from "vitest";
import { pushPayload, classifyPushError } from "@/lib/push-payload";

describe("Flux transaction push", () => {
  it("uses Flux Wallet and the existing logo for money received, with the full amount", () => {
    const payload = pushPayload({ token: "device", origin: "https://wallet.example", notificationId: "note", title: "Money Received", body: "You received ৳500.00 from 1234567890.", txId: "receipt" });
    expect(payload.message.notification).toEqual({ title: "Flux Wallet", body: "Money Received · You received ৳500.00 from 1234567890." });
    expect(payload.message.webpush.notification.icon).toBe("https://wallet.example/favicon.png");
    expect(payload.message.webpush.fcm_options.link).toBe("https://wallet.example/receipt/receipt");
  });
  it("uses the sender's alert and amount without substituting the receiver's alert", () => {
    const payload = pushPayload({ token: "sender", origin: "https://wallet.example", notificationId: "note", title: "Money Sent", body: "You sent ৳25.50 to 9876543210.", txId: "receipt" });
    expect(payload.message.notification.body).toBe("Money Sent · You sent ৳25.50 to 9876543210.");
    expect(payload.message.token).toBe("sender");
  });
  it("opens alerts for notifications without a transaction and uses a stable deduplication tag", () => {
    const payload = pushPayload({ token: "device", origin: "https://wallet.example", notificationId: "note", title: "Test", body: "Connected", txId: null });
    expect(payload.message.webpush.fcm_options.link).toBe("https://wallet.example/notifications");
    expect(payload.message.webpush.notification.tag).toBe("flux-note");
  });
  it("removes only explicitly unregistered tokens, not tokens rejected for malformed payloads", () => {
    expect(classifyPushError(404, '{"errorCode":"UNREGISTERED"}')).toBe("stale");
    expect(classifyPushError(400, '{"status":"INVALID_ARGUMENT"}')).toBe("failed");
  });
  it("retries only transient provider failures", () => {
    expect(classifyPushError(429, "quota")).toBe("retry");
    expect(classifyPushError(503, "unavailable")).toBe("retry");
    expect(classifyPushError(403, "denied")).toBe("failed");
  });
});