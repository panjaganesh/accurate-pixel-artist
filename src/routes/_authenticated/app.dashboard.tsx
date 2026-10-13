import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Search, SlidersHorizontal, RefreshCw, MapPin, ArrowRight, FileText, CheckCircle2, Circle, Sparkles, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { profileCompletion, profileQuery } from "@/lib/auth";
import { useState } from "react";
import { jobsQuery, matchJob, isExpired, baseResumeQuery, resumeKeywords, applicationsQuery, savedJobsQuery, jobSearchSchema, list, type JobSearch } from "@/lib/jobs";
import { DashboardJobCard } from "@/components/jobs/DashboardJobCard";
import { JobFilters } from "@/components/jobs/JobFilters";
import { useToggleSave } from "@/components/jobs/useJobActions";
import { compareRecommended, hasRecommendationProfile, isRelevantRecommendation } from "@/lib/job-recommendations";
import { SavedJobsContent } from "@/components/jobs/SavedJobsContent";
import { ApplicationsContent } from "@/components/jobs/ApplicationsContent";
import { DashboardSearchTools } from "@/components/jobs/DashboardSearchTools";
import { cn } from "@/lib/utils";

const dashboardSearch = jobSearchSchema.extend({ view: z.enum(["latest", "recommended", "saved", "applications"]).optional() });

export const Route = createFileRoute("/_authenticated/app/dashboard")({
  validateSearch: dashboardSearch,
  head: () => ({ meta: [
    { title: "US Job Dashboard — CareerPilot" },
    { name: "description", content: "Browse the latest United States job openings and compare roles with your resume and career profile." },
    { property: "og:title", content: "US Job Dashboard — CareerPilot" },
    { property: "og:description", content: "Your latest US openings, saved jobs, and personalized career matches." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(profileQuery(context.user.id)),
    context.queryClient.ensureQueryData(applicationsQuery(context.user.id)),
    context.queryClient.ensureQueryData(savedJobsQuery(context.user.id)),
    context.queryClient.ensureQueryData(jobsQuery),
    context.queryClient.ensureQueryData(baseResumeQuery(context.user.id)),
  ]),
  component: Dashboard,
});

function Dashboard() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const { data: apps } = useSuspenseQuery(applicationsQuery(user.id));
  const { data: saved } = useSuspenseQuery(savedJobsQuery(user.id));
  const { data: jobs, isFetching } = useSuspenseQuery(jobsQuery);
  const { data: resume } = useSuspenseQuery(baseResumeQuery(user.id));
  const toggle = useToggleSave(user.id);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const completion = profileCompletion(profile);
  const resumeKw = resumeKeywords(resume?.content);
  const recommendationReady = hasRecommendationProfile(profile, resumeKw);
  const savedSet = new Set(saved.map((s) => s.job_id));
  const view = search.view ?? "latest";
  const patch = (p: Partial<JobSearch> & { view?: "latest" | "recommended" | "saved" | "applications" }) => navigate({ search: (prev) => ({ ...prev, ...p, page: undefined }), replace: true });
  const isFeed = view === "latest" || view === "recommended";
  const live = jobs.filter((j) => !isExpired(j));
  const companies = [...new Set(live.map((j) => j.company))].sort();
  const skills = [...new Set(live.flatMap((j) => j.skills))].sort();
  const results = live.map((job) => ({ job, match: matchJob(job, profile, resumeKw) })).filter(({ job, match }) => {
    const term = search.q?.toLowerCase();
    const salary = (job.salary_max ?? job.salary_min ?? 0) * ({ year: 1, month: 12, hour: 2080 }[job.salary_period ?? "year"] ?? 1);
    return (!term || [job.title, job.company, job.description, ...job.skills].join(" ").toLowerCase().includes(term)) &&
      (!search.location || job.location?.toLowerCase().includes(search.location.toLowerCase())) &&
      (!search.mode || list(search.mode).includes(job.work_mode ?? "")) &&
      (!search.type || list(search.type).includes(job.employment_type ?? "")) &&
      (!search.level || list(search.level).includes(job.experience_level ?? "")) &&
      (!search.industry || list(search.industry).includes(job.industry ?? "")) &&
      (!search.company || list(search.company).includes(job.company)) &&
      (!search.skills || list(search.skills).every((s) => job.skills.includes(s))) &&
      (!search.salaryMin || salary >= search.salaryMin) &&
      (!search.currency || job.salary_currency === search.currency) &&
      (!search.posted || +new Date(job.posted_at) >= Date.now() - search.posted * 86400000) &&
      (!search.sponsorship || job.sponsorship === true) &&
      (!search.matchMin || (match.score ?? 0) >= search.matchMin) &&
      (view !== "recommended" || (recommendationReady && isRelevantRecommendation(job, match, profile)));
  }).sort((a, b) => {
    if (view === "recommended") return compareRecommended(a, b);
    const newest = +new Date(b.job.posted_at) - +new Date(a.job.posted_at);
    const yearly = (job: typeof a.job) => (job.salary_max ?? job.salary_min ?? -1) * ({ year: 1, month: 12, hour: 2080 }[job.salary_period ?? "year"] ?? 1);
    if (search.sort === "salary") return yearly(b.job) - yearly(a.job);
    if (search.sort === "relevance") return ((b.match.score ?? 50) - (Date.now() - +new Date(b.job.posted_at)) / 86400000) - ((a.match.score ?? 50) - (Date.now() - +new Date(a.job.posted_at)) / 86400000);
    return (search.sort === "match" || (view === "recommended" && !search.sort)) ? (b.match.score ?? -1) - (a.match.score ?? -1) || newest : newest;
  });
  const visible = results.slice(0, 15 * (search.page ?? 1));
  const filterCount = Object.entries(search).filter(([key, value]) => !["view", "sort", "page", "job"].includes(key) && value != null && value !== "").length;
  const upcoming = apps.filter((a) => a.interview_at && +new Date(a.interview_at) > Date.now()).sort((a, b) => +new Date(a.interview_at ?? "") - +new Date(b.interview_at ?? "")).slice(0, 3);
  const clear = () => navigate({ search: { view }, replace: true });
  const selectClass = "h-9 max-w-full rounded-md border border-border bg-mint px-2 text-xs font-medium text-accent-foreground";

  return (
    <div className="mx-auto max-w-[1600px]">
      <div className="sticky top-16 z-20 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border bg-background py-3">
        <h1 className="sr-only">US job dashboard</h1>
        <div className="flex max-w-full flex-wrap items-center gap-x-5 gap-y-1 text-sm" role="tablist" aria-label="Job feed">
          {([['latest', 'All openings'], ['recommended', 'Recommended'], ['saved', 'Saved Jobs'], ['applications', 'Applications']] as const).map(([value, label]) => <Button key={value} id={`dashboard-tab-${value}`} variant="ghost" role="tab" aria-selected={view === value} aria-controls="dashboard-content" onClick={() => patch({ view: value, ...(value === "latest" || value === "recommended" ? { sort: undefined } : {}) })} className={cn("h-10 rounded-none border-b-2 px-0 hover:bg-transparent", view === value ? "border-foreground text-foreground" : "border-transparent text-muted-foreground")}>{label}{value === "saved" || value === "applications" ? <span className="rounded-full bg-muted px-1.5 text-xs">{value === "saved" ? saved.length : apps.length}</span> : null}</Button>)}
        </div>
        {isFeed && <label className="relative min-w-0 flex-1 sm:ml-auto sm:max-w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search by title or company" placeholder="Search by title or company" value={search.q ?? ""} onChange={(e) => patch({ q: e.target.value || undefined })} className="h-10 rounded-full border-0 bg-muted pl-9 text-xs" /></label>}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <section id="dashboard-content" role="tabpanel" aria-labelledby={`dashboard-tab-${view}`} className="min-w-0 py-5">
          {view === "saved" ? <SavedJobsContent userId={user.id} /> : view === "applications" ? <ApplicationsContent userId={user.id} /> : <>
          <DashboardSearchTools userId={user.id} search={search} patch={patch} restore={(params) => navigate({ search: { ...params, view }, replace: true })} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mint px-3 text-xs font-medium text-accent-foreground"><MapPin className="h-3.5 w-3.5" />United States</span>
            <select aria-label="Experience level" value={search.level ?? ""} onChange={(e) => patch({ level: e.target.value || undefined })} className={selectClass}><option value="">All levels</option>{["entry", "mid", "senior", "lead", "executive"].map((v) => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)} level</option>)}</select>
            <select aria-label="Employment type" value={search.type ?? ""} onChange={(e) => patch({ type: e.target.value || undefined })} className={selectClass}><option value="">Any employment</option>{["full_time", "part_time", "contract", "internship"].map((v) => <option key={v} value={v}>{v.replaceAll("_", " ")}</option>)}</select>
            <select aria-label="Work mode" value={search.mode ?? ""} onChange={(e) => patch({ mode: e.target.value || undefined })} className={selectClass}><option value="">Any work mode</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">Onsite</option></select>
            <select aria-label="Date posted" value={search.posted ?? ""} onChange={(e) => patch({ posted: e.target.value ? Number(e.target.value) : undefined })} className={selectClass}><option value="">Any date</option><option value="1">Past 24 hours</option><option value="7">Past week</option><option value="30">Past month</option></select>
            <Button size="sm" variant="secondary" className="rounded-md" onClick={() => setFiltersOpen(true)}><SlidersHorizontal />All filters{filterCount ? ` (${filterCount})` : ""}</Button>
            {filterCount > 0 && <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>}
          </div>
          <div className="my-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground" aria-live="polite"><span className="font-semibold text-foreground">{results.length}</span> {view === "recommended" ? "matching roles" : "current openings"}<span className="mx-2">·</span><span className="inline-block h-1.5 w-1.5 rounded-full bg-primary" /> Updating automatically</p>
            <div className="flex items-center gap-1"><Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Refresh job openings" title="Refresh job openings" disabled={isFetching} onClick={() => qc.invalidateQueries({ queryKey: jobsQuery.queryKey })}><RefreshCw className={cn(isFetching && "animate-spin")} /></Button>{view === "recommended" ? <span className="px-2 text-xs text-muted-foreground">Highest match first</span> : <select aria-label="Sort jobs" value={search.sort ?? "date"} onChange={(e) => patch({ sort: e.target.value as JobSearch["sort"] })} className="h-8 rounded-md border border-border bg-background px-2 text-xs"><option value="date">Newest first</option><option value="match">Best match</option><option value="salary">Highest salary</option></select>}</div>
          </div>
          <div className="space-y-4">{visible.map(({ job, match }) => <DashboardJobCard key={job.id} job={job} match={match} saved={savedSet.has(job.id)} saving={toggle.isPending && toggle.variables?.jobId === job.id} onSave={() => toggle.mutate({ jobId: job.id, saved: savedSet.has(job.id) })} />)}</div>
          {!results.length && <div className="py-20 text-center"><Search className="mx-auto mb-4 h-8 w-8 text-muted-foreground" /><h2 className="font-semibold">{view === "recommended" ? recommendationReady ? "No matching jobs found" : "Complete your profile or upload a resume" : "No openings match these filters"}</h2><div className="mt-4 flex flex-wrap justify-center gap-2">{view === "recommended" && !recommendationReady ? <Button asChild variant="outline"><Link to="/onboarding">Complete your profile</Link></Button> : <Button variant="outline" onClick={clear}>Clear filters</Button>}<Button asChild><Link to="/app/resumes">{view === "recommended" && !recommendationReady ? "Upload a resume" : "Resume Studio"}</Link></Button></div></div>}
          {visible.length < results.length && <Button variant="outline" className="mt-5 w-full" onClick={() => navigate({ search: (s) => ({ ...s, page: (s.page ?? 1) + 1 }), replace: true })}>Show more ({results.length - visible.length} remaining)</Button>}
          </>}
        </section>
        <aside className="border-t border-border bg-background px-1 py-5 xl:border-l xl:border-t-0 xl:pl-5" aria-label="Your career profile">
          <div className="sticky top-20 space-y-6">
            <div className="flex items-center gap-3 border-b border-border pb-5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">{(profile?.full_name || user.email || "U").charAt(0).toUpperCase()}</span><div className="min-w-0"><p className="truncate text-sm font-semibold">{profile?.full_name || "Your profile"}</p><Link to="/app/profile" className="text-xs text-muted-foreground hover:text-primary">View profile</Link></div></div>
            <section><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Your search preferences</h2><Button asChild variant="ghost" size="icon" className="h-8 w-8" title="Edit preferences"><Link to="/onboarding" aria-label="Edit preferences"><SlidersHorizontal /></Link></Button></div><p className="mt-3 border-l-2 border-primary pl-3 text-xs leading-relaxed">{profile?.target_roles.length ? profile.target_roles.join(", ") : "All roles"}<br /><span className="text-muted-foreground">Within the United States</span></p></section>
            <section className="border-y border-border py-5"><h2 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" />Career profile</h2><div className="my-4 flex items-center gap-3"><Progress value={completion.percent} className="h-2" aria-label="Profile completion" /><span className="text-sm font-bold">{completion.percent}%</span></div><Link to="/app/resumes" className="flex min-h-10 items-center gap-2 text-xs">{resume?.content ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Circle className="h-4 w-4 text-muted-foreground" />} {resume?.content ? "Resume uploaded" : "Upload your resume"}<ArrowRight className="ml-auto h-3.5 w-3.5" /></Link><Link to="/onboarding" className="flex min-h-10 items-center gap-2 text-xs">{completion.percent === 100 ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Circle className="h-4 w-4 text-muted-foreground" />} Complete your profile<ArrowRight className="ml-auto h-3.5 w-3.5" /></Link></section>
            <section><h2 className="flex items-center gap-2 text-sm font-semibold"><FileText className="h-4 w-4 text-primary" />Resume keywords</h2>{resumeKw.length ? <div className="mt-3 flex flex-wrap gap-1.5">{resumeKw.slice(0, 12).map((k) => <span key={k} className="rounded bg-mint px-2 py-1 text-[11px] text-accent-foreground">{k}</span>)}</div> : <Link to="/app/resumes" className="mt-3 block text-xs text-primary">Add a resume <ArrowRight className="inline h-3 w-3" /></Link>}</section>
            <section className="border-t border-border pt-5"><h2 className="flex items-center gap-2 text-sm font-semibold"><CalendarClock className="h-4 w-4 text-primary" />Upcoming interviews</h2>{upcoming.length ? upcoming.map((a) => <Link key={a.id} to="/app/applications" className="mt-3 block text-xs"><span className="font-medium">{a.company} · {a.title}</span><span className="mt-1 block text-muted-foreground">{new Date(a.interview_at ?? "").toLocaleString()}</span></Link>) : <p className="mt-3 text-xs text-muted-foreground">No interviews scheduled.</p>}</section>
          </div>
        </aside>
      </div>
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}><SheetContent side="right" className="overflow-y-auto"><SheetHeader><SheetTitle>Filter openings</SheetTitle></SheetHeader><div className="p-4"><JobFilters search={search} patch={patch} companies={companies} skills={skills} hasProfile={!!profile?.onboarding_completed} /><Button className="mt-5 w-full" onClick={() => setFiltersOpen(false)}>Show {results.length} jobs</Button></div></SheetContent></Sheet>
    </div>
  );
}
