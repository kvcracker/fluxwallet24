import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FluxMark } from "./Logo";
import { registerPushDevice, unregisterPushDevice, sendPushTest, preparePushTransport } from "@/lib/push.functions";
import { currentPushToken, enableWebPush, removeWebPush, type PushStatus } from "@/lib/web-push";

const messages: Record<PushStatus, string> = {
  registered: "Flux Wallet push is on for this device. Money sent and received alerts include the amount.",
  "not-configured": "Phone push is not configured yet. Update the Firebase connection and select Include web push.",
  unsupported: "This browser or app wrapper does not support web push. Use a supported browser; iPhone users need a Home Screen web app.",
  "open-in-new-tab": "Open the preview in its own tab, or open the published app, to enable phone notifications.",
  denied: "Notifications are blocked. Allow notifications in your browser’s site settings, then try again.",
  off: "Get Flux Wallet alerts on your phone, with our logo and the amount sent or received—even when this page is closed.",
};

export function PushSettings() {
  const register = useServerFn(registerPushDevice);
  const prepare = useServerFn(preparePushTransport);
  const unregister = useServerFn(unregisterPushDevice);
  const test = useServerFn(sendPushTest);
  const [status, setStatus] = useState<PushStatus>("off");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void prepare().catch(() => { /* Enable will surface registration failures. */ });
    let active = true;
    void currentPushToken().then(async (token) => {
      if (!token || !active) return;
      await register({ data: { token } });
      if (active) setStatus("registered");
    }).catch(() => { if (active) setStatus("off"); });
    return () => { active = false; };
  }, [register, prepare]);

  async function enable() {
    setBusy(true);
    try {
      await prepare();
      const result = await enableWebPush();
      if (result.status === "registered" && result.token) {
        await register({ data: { token: result.token } });
        toast.success("Flux Wallet push notifications on");
      }
      setStatus(result.status);
    } catch { toast.error("Could not enable phone push. Please try again."); }
    finally { setBusy(false); }
  }

  async function disable() {
    setBusy(true);
    try {
      const token = await currentPushToken();
      if (token) await unregister({ data: { token } });
      await removeWebPush();
      setStatus("off");
      toast.success("Phone push turned off for this device");
    } catch { toast.error("Could not turn off phone push. Please try again."); }
    finally { setBusy(false); }
  }

  async function sendTest() {
    setBusy(true);
    try {
      const token = await currentPushToken();
      if (!token) throw new Error("No registration");
      await test({ data: { token } });
      toast.success("Test alert queued. Check your phone notifications.");
    } catch { toast.error("Could not queue the test alert. Enable push and try again."); }
    finally { setBusy(false); }
  }

  return <section aria-label="Phone push notifications" className="mb-4 rounded-2xl border bg-accent/40 p-4">
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
      <FluxMark className="size-10" />
      <div className="min-w-0"><p className="flex items-center gap-2 font-semibold"><BellRing className="size-4 text-primary-glow" />Flux Wallet phone alerts</p>
        <p className="mt-1 text-sm text-muted-foreground" role="status">{messages[status]}</p></div>
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      {status === "registered" ? <><Button size="sm" disabled={busy} onClick={sendTest} className="rounded-xl">Send test alert</Button><Button size="sm" variant="outline" disabled={busy} onClick={disable} className="rounded-xl">Turn off phone push</Button></> :
        <Button size="sm" disabled={busy} onClick={enable} className="rounded-xl">{busy ? "Setting up…" : "Enable phone push"}</Button>}
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Your device controls notification appearance. Amounts may appear on your lock screen. App converters may require their own native push setup.</p>
  </section>;
}