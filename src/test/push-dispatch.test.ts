import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ claim: vi.fn(), update: vi.fn(), remove: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  rpc: mocks.claim,
  from: (table: string) => ({
    update: (value: unknown) => { mocks.update(value); return { eq: () => ({ eq: async () => ({ error: null }) }) }; },
    delete: () => { mocks.remove(table); return { eq: () => ({ eq: async () => ({ error: null }) }) }; },
  }),
} }));
import { dispatchNotification } from "@/lib/push.server";

describe("Server push delivery", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("LOVABLE_API_KEY", "test-key");
    vi.stubEnv("FIREBASE_MESSAGING_API_KEY", "test-connection");
  });
  it("sends no duplicate push when the database claim has no pending delivery", async () => {
    mocks.claim.mockResolvedValue({ data: [], error: null });
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect(await dispatchNotification("note")).toEqual({ sent: 0 });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("sends only the database-authorized recipient device and records success", async () => {
    mocks.claim.mockResolvedValue({ data: [{ device_id: "device", token: "recipient-token", origin: "https://wallet.example", title: "Money Received", body: "৳500.00", tx_id: "tx" }], error: null });
    const fetcher = vi.fn().mockResolvedValue(new Response("{}", { status: 200 })); vi.stubGlobal("fetch", fetcher);
    expect(await dispatchNotification("note")).toEqual({ sent: 1 });
    const options = fetcher.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(options.body)).message.token).toBe("recipient-token");
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ status: "sent", error_code: null }));
  });
  it("removes a stale device rather than retrying it", async () => {
    mocks.claim.mockResolvedValue({ data: [{ device_id: "device", token: "stale-token", origin: "https://wallet.example", title: "Sent", body: "৳5.00", tx_id: null }], error: null });
    const fetcher = vi.fn().mockResolvedValue(new Response('{"errorCode":"UNREGISTERED"}', { status: 404 })); vi.stubGlobal("fetch", fetcher);
    await dispatchNotification("note");
    expect(mocks.remove).toHaveBeenCalledWith("push_devices");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});