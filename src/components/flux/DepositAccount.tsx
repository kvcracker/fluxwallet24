import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function DepositAccount({ account }: { account: string }) {
  const [copied, setCopied] = useState(false);

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(account);
      setCopied(true);
      toast.success("নাম্বার কপি হয়েছে");
    } catch {
      setCopied(false);
      toast.error("কপি করা যায়নি। নাম্বারটি চেপে ধরে কপি করুন।");
    }
  }

  return (
    <section aria-label="টাকা পাঠানোর নাম্বার" className="min-w-0 rounded-2xl border border-primary/40 bg-primary/10 p-4">
      <p className="mb-3 text-sm font-medium text-muted-foreground">টাকা পাঠানোর নাম্বার / অ্যাকাউন্ট</p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p dir="ltr" className="min-w-0 select-all break-all font-mono text-xl font-bold leading-relaxed text-foreground sm:text-2xl">{account}</p>
        <Button type="button" variant="outline" onClick={copyAccount} aria-label="নাম্বার কপি করুন" className="h-11 shrink-0 gap-2 rounded-xl border-primary/40 bg-card px-3">
          {copied ? <Check className="size-4 text-primary-glow" /> : <Copy className="size-4" />}
          <span aria-live="polite">{copied ? "কপি হয়েছে" : "কপি"}</span>
        </Button>
      </div>
    </section>
  );
}