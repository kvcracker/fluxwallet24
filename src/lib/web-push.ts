export type PushStatus = "registered" | "not-configured" | "unsupported" | "open-in-new-tab" | "denied" | "off";

function config() {
  const appId = import.meta.env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID"] as string | undefined;
  return {
    apiKey: import.meta.env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY"] as string | undefined,
    projectId: import.meta.env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID"] as string | undefined,
    appId,
    messagingSenderId: appId?.split(":")[1],
    vapidKey: import.meta.env["VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY"] as string | undefined,
  };
}

async function messaging() {
  const c = config();
  if (!c.apiKey || !c.projectId || !c.appId || !c.messagingSenderId || !c.vapidKey) return null;
  const [{ initializeApp, getApps }, { getMessaging, isSupported }] = await Promise.all([import("firebase/app"), import("firebase/messaging")]);
  if (!(await isSupported())) return null;
  const app = getApps().find((a) => a.name === "flux-push") ?? initializeApp({ apiKey: c.apiKey, projectId: c.projectId, appId: c.appId, messagingSenderId: c.messagingSenderId }, "flux-push");
  return { messaging: getMessaging(app), c };
}

export async function enableWebPush(): Promise<{ status: PushStatus; token?: string }> {
  if (window.top !== window.self) return { status: "open-in-new-tab" };
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !window.isSecureContext) return { status: "unsupported" };
  const c = config();
  if (!c.apiKey || !c.projectId || !c.appId || !c.messagingSenderId || !c.vapidKey) return { status: "not-configured" };
  const supported = await messaging();
  if (!supported) return { status: "unsupported" };
  const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (permission !== "granted") return { status: "denied" };
  const query = new URLSearchParams({ apiKey: c.apiKey, projectId: c.projectId, appId: c.appId, messagingSenderId: c.messagingSenderId });
  const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${query}`);
  const { getToken } = await import("firebase/messaging");
  const token = await getToken(supported.messaging, { vapidKey: c.vapidKey, serviceWorkerRegistration: registration });
  return token ? { status: "registered", token } : { status: "denied" };
}

// No local copy of a private device token: retrieve the SDK's current registration.
export async function currentPushToken(): Promise<string | null> {
  if (!("Notification" in window) || Notification.permission !== "granted" || !("serviceWorker" in navigator)) return null;
  const supported = await messaging();
  if (!supported) return null;
  const registration = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js");
  if (!registration) return null;
  const { getToken } = await import("firebase/messaging");
  return await getToken(supported.messaging, { ...(supported.c.vapidKey ? { vapidKey: supported.c.vapidKey } : {}), serviceWorkerRegistration: registration }) || null;
}

export async function removeWebPush() {
  const supported = await messaging();
  if (supported) {
    const { deleteToken } = await import("firebase/messaging");
    await deleteToken(supported.messaging);
  }
}