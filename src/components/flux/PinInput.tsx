import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export function PinInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <InputOTP maxLength={6} value={value} onChange={(v) => onChange(v.replace(/\D/g, ""))} autoFocus={autoFocus} inputMode="numeric" aria-label="Wallet PIN">
      <InputOTPGroup className="gap-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <InputOTPSlot key={i} index={i} className="size-11 rounded-xl border bg-secondary text-lg [-webkit-text-security:disc]" />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}
