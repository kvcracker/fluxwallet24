import { afterEach, describe, expect, it, vi } from "vitest";
import { enableWebPush } from "@/lib/web-push";

describe("Push permission safeguards", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it("does not request permission inside the preview frame", async () => {
    const requestPermission = vi.fn();
    vi.stubGlobal("window", { top: {}, self: {} });
    vi.stubGlobal("Notification", { requestPermission });
    expect(await enableWebPush()).toEqual({ status: "open-in-new-tab" });
    expect(requestPermission).not.toHaveBeenCalled();
  });
  it("reports unsupported wrappers without pretending push is enabled", async () => {
    const frame = {};
    vi.stubGlobal("window", { top: frame, self: frame });
    expect(await enableWebPush()).toEqual({ status: "unsupported" });
  });
  it("reports missing Firebase configuration before asking for notification permission", async () => {
    const frame = {};
    const requestPermission = vi.fn();
    vi.stubGlobal("window", { top: frame, self: frame, Notification: { requestPermission }, isSecureContext: true });
    vi.stubGlobal("navigator", { serviceWorker: {} });
    vi.stubEnv("VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID", "");
    expect(await enableWebPush()).toEqual({ status: "not-configured" });
    expect(requestPermission).not.toHaveBeenCalled();
  });
});