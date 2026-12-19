import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ handlers: [] as { middleware: unknown[]; validator?: { parse: (value: unknown) => unknown }; run?: (args: { data: { token: string }; context: { supabase: unknown } }) => Promise<unknown> }[] }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const record: (typeof state.handlers)[number] = { middleware: [] };
  state.handlers.push(record);
  const builder = {
    middleware: (items: unknown[]) => { record.middleware = items; return builder; },
    inputValidator: (validator: { parse: (value: unknown) => unknown }) => { record.validator = validator; return builder; },
    handler: (run: NonNullable<typeof record.run>) => { record.run = run; return run; },
  };
  return builder;
} }));
vi.mock("@tanstack/react-start/server", () => ({ getRequestUrl: () => new URL("https://flux-example.vercel.app"), setResponseHeader: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: "verified-session" }));
import "@/lib/push.functions";

describe("Owner-bound push registration", () => {
  it("requires a verified session for prepare, register, revoke and test actions", () => {
    expect(state.handlers).toHaveLength(4);
    for (const handler of state.handlers) expect(handler.middleware).toEqual(["verified-session"]);
  });
  it("registers via the authenticated caller and derives Vercel origin on the server", async () => {
    const handler = state.handlers[1];
    if (!handler?.run) throw new Error("Missing registration handler");
    const rpc = vi.fn().mockResolvedValue({ error: null });
    await handler.run({ data: { token: "a-long-device-registration-token" }, context: { supabase: { rpc } } });
    expect(rpc).toHaveBeenCalledWith("register_wallet_push", { _token: "a-long-device-registration-token", _origin: "https://flux-example.vercel.app" });
  });
  it("revoke never accepts another user's ID", async () => {
    const handler = state.handlers[2];
    if (!handler?.run) throw new Error("Missing revoke handler");
    const rpc = vi.fn().mockResolvedValue({ error: null });
    await handler.run({ data: { token: "a-long-device-registration-token" }, context: { supabase: { rpc } } });
    expect(rpc).toHaveBeenCalledWith("unregister_wallet_push", { _token: "a-long-device-registration-token" });
  });
  it("rejects invalid token input and fails closed when registration is denied", async () => {
    const handler = state.handlers[1];
    if (!handler?.run || !handler.validator) throw new Error("Missing registration handler");
    expect(() => handler.validator?.parse({ token: "short" })).toThrow();
    await expect(handler.run({ data: { token: "a-long-device-registration-token" }, context: { supabase: { rpc: vi.fn().mockResolvedValue({ error: new Error("denied") }) } } })).rejects.toThrow("Unable to register this device");
  });
});