import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  handler: undefined as undefined | ((args: { data: { methodIds: string[] }; context: { supabase: unknown } }) => Promise<unknown>),
  validator: undefined as undefined | { parse: (input: unknown) => unknown },
  middleware: [] as unknown[],
  sign: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: (items: unknown[]) => { state.middleware = items; return builder; },
      inputValidator: (validator: { parse: (input: unknown) => unknown }) => { state.validator = validator; return builder; },
      handler: (handler: typeof state.handler) => { state.handler = handler; return handler; },
    };
    return builder;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: "verified-session" }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { storage: { from: () => ({ createSignedUrls: state.sign }) } },
}));
import "@/lib/payment-logos.functions";

const methodId = "00000000-0000-4000-8000-000000000001";
function run(methods: { id: string; logo_url: string | null }[], error: unknown = null) {
  const inFilter = vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue({ data: methods, error }) });
  const supabase = { from: () => ({ select: () => ({ in: inFilter }) }) };
  if (!state.handler) throw new Error("Missing logo handler");
  return { result: state.handler({ data: { methodIds: [methodId] }, context: { supabase } }), inFilter };
}
describe("Payment logo authorization", () => {
  beforeEach(() => { state.sign.mockReset(); state.sign.mockResolvedValue({ data: [], error: null }); });
  it("requires a verified session", () => {
    expect(state.middleware).toEqual(["verified-session"]);
  });
  it("signs only paths returned by the caller-scoped method query", async () => {
    const { result, inFilter } = run([{ id: methodId, logo_url: "approved/logo.png" }]);
    await result;
    expect(inFilter).toHaveBeenCalledWith("id", [methodId]);
    expect(state.sign).toHaveBeenCalledWith(["approved/logo.png"], 300);
  });
  it("does not sign anything when a method is hidden from the caller", async () => {
    expect(await run([]).result).toEqual([]);
    expect(state.sign).not.toHaveBeenCalled();
  });
  it("fails closed when caller authorization cannot be read", async () => {
    await expect(run([], new Error("denied")).result).rejects.toThrow("Unable to load payment logos");
    expect(state.sign).not.toHaveBeenCalled();
  });
  it("rejects paths in place of payment method identifiers", () => {
    if (!state.validator) throw new Error("Missing input validator");
    expect(() => state.validator?.parse({ methodIds: ["private/unrelated.png"] })).toThrow();
  });
});