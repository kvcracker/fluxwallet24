# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Transaction phone push

- Alerts → **Enable phone push** registers only the signed-in user's browser. The notification title is **Flux Wallet**, the icon is `/favicon.png` (the existing Flux logo), and the body includes Money Sent/Money Received and the amount. Notification clicks open the receipt.
- Firebase Messaging is connected. Its connection must have **Include web push** enabled and all four public web variables configured: `VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_WEB_API_KEY`, `VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_PROJECT_ID`, `VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_APP_ID`, `VITE_LOVABLE_CONNECTOR_FIREBASE_MESSAGING_VAPID_KEY`. The sender ID is derived from the App ID.
- Permission must be granted in a top-level HTTPS page, not the embedded editor preview. The messaging worker does not cache pages. Browser/OS settings control sound, lock-screen visibility, banners and the displayed small icon; exact bKash-style appearance cannot be forced by a website.
- New notification rows create private per-device delivery jobs and invoke `/api/public/push/dispatch` after commit. The route verifies the managed bearer credential, claims pending jobs, then sends via the connected Firebase service. Duplicate callbacks cannot claim a completed delivery. Transient provider errors receive bounded retries; persistent failures remain recorded, without a polling job. Push failures never reverse a wallet transfer.
- Sign-out revokes this device's server registration before clearing the session. Device tokens and dispatch credentials are not readable through the public Data API. Registrations expire after 30 days without refresh.

### GitHub and Vercel handoff

GitHub sync copies source, not Cloud data or secrets. This is a TanStack Start app, not a static-only site: its authenticated server functions and dispatch route need a working server deployment. Use the official Lovable self-hosting guidance for the hosting adapter. Preserve the Lovable Cloud data and migrations; do not replace the wallet backend with browser-only balance updates.

Keep the protected dispatch service published on Lovable; the callback is pinned to its immutable production URL. Open Alerts on the Lovable-hosted app once to prepare the connection. Vercel-hosted registration/test/revocation use authenticated, owner-bound database RPCs and need only the Cloud public URL/key plus the four public Firebase variables at build time, not a service-role secret. Standard `https://<name>.vercel.app` origins are allowed; a custom domain must be added to the registration allowlist before use. Users must enable push again on the new origin. **Cloud's service-role secret is not available for export**: moving the privileged dispatch service itself off Lovable needs a separately arranged secure backend; copying the repository is not enough. Do not copy private credentials into GitHub. Keep the Lovable dispatch deployment live while serving the website from Vercel.

### Website-to-app converters

Browser push does not automatically become native Android WebView push. AppsGeyser documents a separate OneSignal push setup on eligible premium plans: https://support.appsgeyser.com/hc/en-us/articles/8935578175900-Boost-user-engagement-with-Push-Notifications-feature . Per-user transaction delivery in that native wrapper needs its supported native registration/identity bridge and must be tested in the generated APK. No such bridge or APK was supplied, so native converter delivery is not claimed here. The web UI explicitly reports unsupported wrappers rather than claiming registration succeeded.
