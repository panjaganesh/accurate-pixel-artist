<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Public marketing pages wrap content in `SiteLayout` (src/components/site); static marketing copy lives in `src/lib/content.ts` so pages stay data-driven.
- Feature pages use one dynamic route `/features/$slug` driven by the `features` array — add a feature by adding data, not a route file.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate redirects to `/login?redirect=`); app pages render inside the `_authenticated/app.tsx` shell. Why: one gate, one shell.
- App data is read/written from the browser client under row-level security scoped to `auth.uid()`; roles live in `user_roles` checked via `has_role`. Why: users can only ever touch their own rows.
- Unbuilt app sections are served by `app.$section.tsx`; when a section is built, add a static route file and repoint its `NAV` entry in AppShell. Why: every sidebar link resolves during phased delivery.
