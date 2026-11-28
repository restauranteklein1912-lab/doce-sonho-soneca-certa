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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Content routes use shared leaf-page metadata with unique titles and descriptions; root metadata is not a substitute for leaf metadata.
- Administrative reads must check `has_role` through the authenticated caller's client before importing the privileged client; expose only paginated account metadata, never baby or health records, to preserve privacy.
- Resolve member navigation after the persisted session is validated; keep password recovery on a public app route and preserve the separate sales destination for visitors.
- All UI copy lives in `src/i18n/strings.ts` (library articles in `src/lib/content.ts`) so the app can be translated; never hardcode interface text in components.
- Premium limits are enforced in the database (RLS + `is_premium()` + baby-limit trigger); UI gating in `src/config.ts` is only presentation.
- Hotmart webhook is the TanStack server route `/api/public/hotmart-webhook` (not an Edge Function), verified by the `HOTMART_HOTTOK` secret.
- Persist Hotmart entitlement changes through the service-only atomic `process_hotmart_event` RPC and transaction/event ledger; original approval timestamps and transaction deduplication prevent replay extensions.
- Link pending entitlements under the same email advisory lock on profile creation and through the self-only `reconcile_my_premium` RPC; this closes signup races without exposing payment rows.
- Refresh app-data while waiting for payment and on window focus; reconcile pending purchases before reading the profile so access changes do not require signing in again.
- Sleep reference table and schedule math live in `src/lib/sleep.ts` with tests next to it.
