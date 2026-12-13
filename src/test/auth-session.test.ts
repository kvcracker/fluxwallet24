import { describe, expect, it } from "vitest";
import { signedInDestination } from "@/lib/auth-session";

describe("Returning wallet users", () => {
  it("opens the dashboard for a restored signed-in user", () => {
    expect(signedInDestination("restored-wallet-user")).toBe("/dashboard");
  });
  it("does not redirect while session restoration is pending", () => {
    expect(signedInDestination(undefined)).toBeNull();
  });
  it("keeps sign-in available after sign-out", () => {
    expect(signedInDestination(null)).toBeNull();
  });
});