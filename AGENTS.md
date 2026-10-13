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
- Profile renders its five anchored sections from the existing profile query; Personal edits update only the authenticated user's profile through the browser client and refresh that query. Unsupported education, employment-history, and equal-employment records remain empty. Why: preserve ownership policies and never invent records.
- The dashboard uses `DashboardJobCard` and four URL-selected tabs, reusing existing job queries, filters, save mutations, and extracted `SavedJobsContent`/`ApplicationsContent`; legacy saved/application URLs redirect to the corresponding Dashboard tab. Why: consolidate navigation without duplicating storage or losing existing workflows.
- Public marketing pages wrap content in `SiteLayout` (src/components/site); static marketing copy lives in `src/lib/content.ts` so pages stay data-driven.
- Feature pages use one dynamic route `/features/$slug` driven by the `features` array — add a feature by adding data, not a route file.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate redirects to `/login?redirect=`); app pages render inside the `_authenticated/app.tsx` shell. Why: one gate, one shell.
- App data is read/written from the browser client under row-level security scoped to `auth.uid()`; roles live in `user_roles` checked via `has_role`. Why: users can only ever touch their own rows.
- Unbuilt app sections are served by `app.$section.tsx`; when a section is built, add a static route file and repoint its `NAV` entry in AppShell. Why: every sidebar link resolves during phased delivery.
- Job matching is a deterministic, documented rule-based scorer in `src/lib/jobs.ts` (`matchJob`) that combines profile skills with keywords found in the saved resume; it must stay labeled "rule-based estimate" in UI until an AI scorer with structured, validated output replaces it. Why: never present heuristics as AI or as offer probability.
- Job search filters live entirely in URL search params (`jobSearchSchema`) and filtering runs client-side over the cached jobs list. Why: shareable links; demo catalog is small — move filtering server-side if the catalog grows past a few thousand rows.
- Application status history is written by a database trigger, not app code. Why: history can't be skipped or forged from the client.
- AI calls go through the Lovable AI Gateway Responses API from server functions only (`src/lib/ai-gateway.server.ts` provider; prompts in `*.functions.ts` handlers). Use the `instructions` option, never system messages. Validate model output against real DB ids before saving. Why: keys stay server-side and AI can't invent jobs.
- AI job suggestions are generated only on explicit user action and cached per user in `ai_job_suggestions`. Why: avoids paying for a model call on every page load.
- Dashboard Recommended uses the existing rule-based match cards and the relevance/ordering helpers in `src/lib/job-recommendations.ts`, without mounting AI suggestions; relevance requires skills or meaningful target-role title overlap, excludes blockers/expiry, and always sorts score then recency. Why: prevent preference-only recommendations and keep ranking deterministic across URL sort values.
- Job collection is admin-configured in `job_sources` and run by `src/lib/job-sync.server.ts` using per-kind adapters in `src/lib/job-feeds.server.ts` (official APIs/feeds first; the JSON-LD career-page adapter checks robots.txt and never bypasses blocks). pg_cron pings `/api/public/hooks/sync-jobs` every 15 min and the route only runs when `job_sync_settings.next_run_at` is due; jobs are never deleted, only marked `is_active=false` after N consecutive successful misses, and a source returning zero listings never expires anything. Only US openings are kept per source (`isUSJob`). Why: compliant collection, no overlapping runs (claim_job_source lock), history preserved.
