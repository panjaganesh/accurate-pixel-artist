import { createFileRoute } from "@tanstack/react-router";

// Called every 15 minutes by the database scheduler. It only collects public job listings
// when the admin-configured interval is due; work is idempotent and returns no private data.
export const Route = createFileRoute("/api/public/hooks/sync-jobs")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: settings } = await supabaseAdmin.from("job_sync_settings").select("next_run_at").eq("id", 1).single();
        if (settings && new Date(settings.next_run_at).getTime() > Date.now()) {
          return Response.json({ skipped: true, next_run_at: settings.next_run_at });
        }
        const { runSync } = await import("@/lib/job-sync.server");
        const results = await runSync(supabaseAdmin, "schedule");
        return Response.json({ results: results.map(({ source, status, fetched, new: n, updated, expired }) => ({ source, status, fetched, new: n, updated, expired })) });
      },
    },
  },
});
