<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Restore public-page sign-in state from the single root auth subscriber through AuthSessionContext; keep the integration-managed protected gate unchanged to avoid competing guards.
- Defer router invalidation outside auth callbacks and ignore repeated same-user sign-in events so tab focus cannot trigger redundant auth checks.
- Use the shared FluxLogo component for brand display and derive the local favicon from the same selected logo asset so browser and app identity stay consistent.
- Keep direct payment-logo storage reads owner/admin scoped; issue short-lived shared logo links only after checking payment-method visibility as the authenticated caller, so unrelated files cannot be downloaded.
- Keep deposit receiving-account display and clipboard feedback in DepositAccount, keyed by method and account so copied state resets when the destination changes.
- Bind has_role membership probes to the signed-in user or an authenticated administrator, using a direct protected role lookup to avoid recursive policies.
- Deliver transaction web push through notification-insert jobs and the authenticated Cloud public dispatch route; use owner-bound RPCs for portable device registration, keep tokens/credentials private, and revoke devices before sign-out.
