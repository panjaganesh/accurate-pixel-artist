import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, BookmarkX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/AppShell";
import { CompanyBadge } from "@/components/jobs/JobCard";
import { MatchRing } from "@/components/site/DashboardPreview";
import { useToggleSave } from "@/components/jobs/useJobActions";
import { profileQuery } from "@/lib/auth";
import { formatSalary, isExpired, jobsQuery, matchJob, savedJobsQuery } from "@/lib/jobs";

export const Route = createFileRoute("/_authenticated/app/saved")({
  head: () => ({ meta: [{ title: "Saved jobs — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(jobsQuery),
      context.queryClient.ensureQueryData(savedJobsQuery(context.user.id)),
      context.queryClient.ensureQueryData(profileQuery(context.user.id)),
    ]),
  component: SavedPage,
});

function SavedPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data: saved } = useSuspenseQuery(savedJobsQuery(user.id));
  const { data: jobs } = useSuspenseQuery(jobsQuery);
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const toggle = useToggleSave(user.id);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<"recent" | "match" | "posted">("recent");

  const rows = useMemo(() => {
    const r = saved.map((s) => {
      const job = jobs.find((j) => j.id === s.job_id) ?? null;
      return { s, job, match: job ? matchJob(job, profile) : null };
    }).filter(({ job }) => !filter || (job && `${job.title} ${job.company}`.toLowerCase().includes(filter.toLowerCase())));
    if (sort === "match") r.sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1));
    if (sort === "posted") r.sort((a, b) => +new Date(b.job?.posted_at ?? 0) - +new Date(a.job?.posted_at ?? 0));
    return r;
  }, [saved, jobs, profile, filter, sort]);

  const saveNote = async (id: string, notes: string) => {
    const { error } = await supabase.from("saved_jobs").update({ notes: notes.slice(0, 2000) || null }).eq("id", id);
    if (error) { toast.error("Couldn't save note."); return; }
    toast.success("Note saved");
    qc.invalidateQueries({ queryKey: ["saved-jobs", user.id] });
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Saved jobs" description={`${saved.length} saved`} />
      {saved.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <p className="font-semibold">No saved jobs yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Save roles from job search to compare them later.</p>
          <Button className="mt-4" asChild><Link to="/app/jobs">Find jobs</Link></Button>
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <Input aria-label="Filter saved jobs" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by title or company" className="h-11 max-w-xs" />
            <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-11 rounded-md border border-input bg-background px-3 text-sm">
              <option value="recent">Recently saved</option><option value="match">Best match</option><option value="posted">Newest posting</option>
            </select>
          </div>
          <ul className="space-y-3">
            {rows.map(({ s, job, match }) => (
              <li key={s.id} className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="flex gap-4">
                  <CompanyBadge name={job?.company ?? "?"} />
                  <div className="min-w-0 flex-1">
                    {job ? (
                      <Link to="/app/jobs/$id" params={{ id: job.id }} className="font-semibold hover:underline">{job.title}</Link>
                    ) : <p className="font-semibold">Listing removed</p>}
                    <p className="text-sm text-muted-foreground">{job ? `${job.company} · ${job.location ?? "Location not listed"} · ${formatSalary(job) ?? "Salary not listed"}` : "This job is no longer available from the source."}</p>
                    {job && isExpired(job) && <p className="mt-1 inline-flex items-center gap-1 text-xs text-destructive"><AlertTriangle className="h-3 w-3" /> Listing expired</p>}
                  </div>
                  {match?.score != null && <MatchRing value={match.score} size={44} />}
                  <Button variant="ghost" size="icon" aria-label="Unsave" onClick={() => toggle.mutate({ jobId: s.job_id, saved: true })}><BookmarkX /></Button>
                </div>
                <NoteEditor initial={s.notes ?? ""} onSave={(n) => saveNote(s.id, n)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function NoteEditor({ initial, onSave }: { initial: string; onSave: (n: string) => void }) {
  const [v, setV] = useState(initial);
  return (
    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
      <Textarea aria-label="Notes" rows={1} value={v} onChange={(e) => setV(e.target.value)} placeholder="Add a note…" className="min-h-11 flex-1" />
      {v !== initial && <Button variant="outline" onClick={() => onSave(v)}>Save note</Button>}
    </div>
  );
}
