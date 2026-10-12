import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { ArrowRight, Bookmark, CalendarClock, FileText, KanbanSquare, Sparkles, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, PageHeader } from "@/components/app/AppShell";
import { profileCompletion, profileQuery } from "@/lib/auth";
import { useState } from "react";
import { jobsQuery, matchJob, isExpired, baseResumeQuery, resumeKeywords } from "@/lib/jobs";
import { MatchRing } from "@/components/site/DashboardPreview";
import { AiSuggestions } from "@/components/jobs/AiSuggestions";

const STATUSES = ["saved", "preparing", "applied", "screening", "interview", "offer", "rejected", "withdrawn"] as const;

const statsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["dashboard-stats", userId],
    queryFn: async () => {
      const [saved, apps] = await Promise.all([
        supabase.from("saved_jobs").select("id", { count: "exact", head: true }),
        supabase.from("applications").select("id,title,company,status,interview_at,interview_tz"),
      ]);
      if (saved.error) throw saved.error;
      if (apps.error) throw apps.error;
      const rows = apps.data ?? [];
      const byStatus = Object.fromEntries(STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]));
      const now = Date.now();
      const upcoming = rows
        .filter((r) => r.interview_at && new Date(r.interview_at).getTime() > now)
        .sort((a, b) => +new Date(a.interview_at!) - +new Date(b.interview_at!))
        .slice(0, 3);
      return { savedCount: saved.count ?? 0, total: rows.length, byStatus, upcoming };
    },
  });

export const Route = createFileRoute("/_authenticated/app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(profileQuery(context.user.id)),
      context.queryClient.ensureQueryData(statsQuery(context.user.id)),
      context.queryClient.ensureQueryData(jobsQuery),
      context.queryClient.ensureQueryData(baseResumeQuery(context.user.id)),
    ]),
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const { data: stats } = useSuspenseQuery(statsQuery(user.id));
  const { data: jobs } = useSuspenseQuery(jobsQuery);
  const { data: resume } = useSuspenseQuery(baseResumeQuery(user.id));
  const [shown, setShown] = useState(15);
  const completion = profileCompletion(profile);
  const resumeKw = resumeKeywords(resume?.content);
  const live = jobs.filter((j) => !isExpired(j));
  const latest = [...live].sort((a, b) => +new Date(b.posted_at) - +new Date(a.posted_at));
  const recs = live
    .map((job) => ({ job, match: matchJob(job, profile, resumeKw) }))
    .filter((r) => r.match.score != null && r.match.blockers.length === 0)
    .sort((a, b) => b.match.score! - a.match.score!)
    .slice(0, 6);
  const first = profile?.full_name?.split(" ")[0];

  const steps = [
    !profile?.onboarding_completed && { label: "Finish setting up your profile", to: "/onboarding" as const },
    completion.percent < 100 && profile?.onboarding_completed && { label: `Add: ${completion.missing.slice(0, 2).join(", ")}`, to: "/onboarding" as const },
    stats.savedCount === 0 && { label: "Browse jobs and save a few that interest you", to: "/app/jobs" as const },
    stats.total === 0 && { label: "Start tracking your first application", to: "/app/applications" as const },
    { label: "Upload or build your resume", section: "resumes" },
  ].filter(Boolean) as { label: string; to?: "/onboarding" | "/app/jobs" | "/app/applications"; section?: string }[];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={first ? `Welcome back, ${first}` : "Welcome to CareerPilot"} description="Here's where your search stands today." />

      {!profile?.onboarding_completed && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 border-primary/30 bg-mint">
          <div>
            <p className="font-semibold">Let's personalize your matches</p>
            <p className="text-sm text-muted-foreground">A few minutes of setup unlocks explained match scores.</p>
          </div>
          <Button asChild><Link to="/onboarding">Continue setup <ArrowRight /></Link></Button>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">Profile completion</p><Target className="h-4 w-4 text-primary" /></div>
          <p className="mt-3 font-display text-3xl font-bold">{completion.percent}%</p>
          <Progress value={completion.percent} className="mt-3 h-2" aria-label="Profile completion" />
          {completion.missing.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Missing: {completion.missing.slice(0, 3).join(", ")}{completion.missing.length > 3 ? "…" : ""}</p>}
        </Card>
        <Card>
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">Saved jobs</p><Bookmark className="h-4 w-4 text-primary" /></div>
          <p className="mt-3 font-display text-3xl font-bold">{stats.savedCount}</p>
          <Link to="/app/saved" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary">View saved <ArrowRight className="h-4 w-4" /></Link>
        </Card>
        <Card>
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-muted-foreground">Applications</p><KanbanSquare className="h-4 w-4 text-primary" /></div>
          <p className="mt-3 font-display text-3xl font-bold">{stats.total}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {STATUSES.filter((s) => stats.byStatus[s]).map((s) => (
              <span key={s} className="rounded-md bg-muted px-2 py-0.5 text-xs capitalize text-muted-foreground">{s}: {stats.byStatus[s]}</span>
            ))}
            {stats.total === 0 && <span className="text-xs text-muted-foreground">No applications tracked yet.</span>}
          </div>
        </Card>
      </div>

      <div className="mt-6"><AiSuggestions userId={user.id} profileReady={!!profile?.onboarding_completed} /></div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><h2 className="font-semibold">Matched to your resume & profile</h2></div>
          {resumeKw.length > 0 && <p className="mt-1 text-xs text-muted-foreground">Using {resumeKw.length} keywords from your resume: {resumeKw.slice(0, 8).join(", ")}{resumeKw.length > 8 ? "…" : ""}</p>}
          {recs.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-border p-8 text-center">
              <p className="font-medium">No recommendations yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Upload your resume or add skills and target roles to get scored matches.</p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {recs.map(({ job, match }) => (
                <li key={job.id}>
                  <Link to="/app/jobs" search={{ job: job.id }} className="flex min-h-14 items-center gap-3 py-3">
                    <MatchRing value={match.score!} size={40} />
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{job.title}</span><span className="block truncate text-sm text-muted-foreground">{job.company} · {job.location}</span></span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Rule-based estimates of fit, not predictions of offers.</p>
        </Card>
        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-primary" /><h2 className="font-semibold">Upcoming interviews</h2></div>
            {stats.upcoming.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No interviews scheduled. Add dates in your application tracker.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {stats.upcoming.map((u) => (
                  <li key={u.id} className="text-sm"><p className="font-medium">{u.title} · {u.company}</p><p className="text-muted-foreground">{new Date(u.interview_at!).toLocaleString()} {u.interview_tz ?? ""}</p></li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /><h2 className="font-semibold">Next steps</h2></div>
            <ul className="mt-4 space-y-1">
              {steps.map((s) => (
                <li key={s.label}>
                  {s.to ? (
                    <Link to={s.to} className="flex min-h-11 items-center justify-between rounded-lg px-2 text-sm hover:bg-muted">{s.label}<ArrowRight className="h-4 w-4 text-muted-foreground" /></Link>
                  ) : (
                    <Link to="/app/$section" params={{ section: s.section! }} className="flex min-h-11 items-center justify-between rounded-lg px-2 text-sm hover:bg-muted">{s.label}<ArrowRight className="h-4 w-4 text-muted-foreground" /></Link>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Latest US job openings</h2>
          <span className="text-xs text-muted-foreground">{latest.length} open roles · newest first · refreshes automatically</span>
        </div>
        <ul className="mt-4 divide-y divide-border">
          {latest.slice(0, shown).map((job) => (
            <li key={job.id}>
              <Link to="/app/jobs" search={{ job: job.id }} className="flex min-h-14 items-center gap-3 py-3">
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{job.title}</span><span className="block truncate text-sm text-muted-foreground">{job.company} · {job.location ?? "United States"}{job.work_mode ? ` · ${job.work_mode}` : ""}</span></span>
                <span className="shrink-0 text-xs text-muted-foreground">{new Date(job.posted_at).toLocaleDateString()}</span>
              </Link>
            </li>
          ))}
        </ul>
        {shown < latest.length && <Button variant="outline" className="mt-3 w-full" onClick={() => setShown((n) => n + 15)}>Show more</Button>}
      </Card>
    </div>
  );
}
