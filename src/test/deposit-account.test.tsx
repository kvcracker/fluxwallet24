import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DepositAccount } from "@/components/flux/DepositAccount";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(cleanup);

describe("deposit receiving account copy", () => {
  it("copies the complete receiving account without submitting a form", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const submit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(<form onSubmit={submit}><DepositAccount account="01712345678" /></form>);
    fireEvent.click(screen.getByRole("button", { name: "নাম্বার কপি করুন" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("01712345678"));
    await screen.findByText("কপি হয়েছে");
    expect(submit).not.toHaveBeenCalled();
  });

  it("does not report success when clipboard access is denied", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<DepositAccount account="01712345678" />);
    fireEvent.click(screen.getByRole("button", { name: "নাম্বার কপি করুন" }));
    const { toast } = await import("sonner");
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("কপি করা যায়নি। নাম্বারটি চেপে ধরে কপি করুন।"));
    expect(screen.queryByText("কপি হয়েছে")).not.toBeInTheDocument();
  });
});