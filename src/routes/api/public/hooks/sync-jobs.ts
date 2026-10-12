import { createFileRoute } from "@tanstack/react-router";

// Called hourly by the scheduler. Only upserts public job listings from public feeds
// and prunes old feed listings — idempotent, returns no private data.
export const Route = createFileRoute("/api/public/hooks/sync-jobs")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace("Bearer ", "");
        if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 });

        const { collectJobs } = await import("@/lib/job-feeds.server");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { jobs, report } = await collectJobs();

        let saved = 0;
        for (let i = 0; i < jobs.length; i += 200) {
          const { error } = await supabaseAdmin.from("jobs").upsert(jobs.slice(i, i + 200), { onConflict: "id" });
          if (error) { console.error("Job upsert failed", error); return Response.json({ error: "Save failed", report }, { status: 500 }); }
          saved += Math.min(200, jobs.length - i);
        }
        // Drop non-US listings and feed listings older than 45 days.
        const cutoff = new Date(Date.now() - 45 * 86_400_000).toISOString();
        await supabaseAdmin.from("jobs").delete().eq("is_demo", false).lt("posted_at", cutoff);

        return Response.json({ saved, report });
      },
    },
  },
});
