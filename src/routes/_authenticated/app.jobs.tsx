import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookmarkPlus, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { JobCard } from "@/components/jobs/JobCard";
import { JobDetail } from "@/components/jobs/JobDetail";
import { JobFilters } from "@/components/jobs/JobFilters";
import { AiSuggestions } from "@/components/jobs/AiSuggestions";
import { useSavedSet, useToggleSave } from "@/components/jobs/useJobActions";
import { profileQuery } from "@/lib/auth";
import { baseResumeQuery, resumeKeywords, jobSearchSchema, jobsQuery, list, matchJob, savedJobsQuery, isExpired, type JobSearch } from "@/lib/jobs";

const PAGE = 8;
const YEAR: Record<string, number> = { year: 1, month: 12, hour: 2080 };

export const Route = createFileRoute("/_authenticated/app/jobs")({
  validateSearch: jobSearchSchema,
  head: () => ({ meta: [{ title: "Find jobs — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(jobsQuery),
      context.queryClient.ensureQueryData(profileQuery(context.user.id)),
      context.queryClient.ensureQueryData(savedJobsQuery(context.user.id)),
      context.queryClient.ensureQueryData(baseResumeQuery(context.user.id)),
    ]),
  component: JobsPage,
});

const CHIP_FIELDS: (keyof JobSearch)[] = ["q", "location", "mode", "type", "level", "industry", "company", "skills", "salaryMin", "currency", "posted", "sponsorship", "matchMin"];

function JobsPage() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const qc = useQueryClient();
  const { data: jobs } = useSuspenseQuery(jobsQuery);
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const { data: resume } = useSuspenseQuery(baseResumeQuery(user.id));
  const resumeKw = useMemo(() => resumeKeywords(resume?.content), [resume?.content]);
  const savedSet = useSavedSet(user.id);
  const toggle = useToggleSave(user.id);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [q, setQ] = useState(search.q ?? "");
  const [loc, setLoc] = useState(search.location ?? "");

  const patch = (p: Partial<JobSearch>) => navigate({ search: (prev) => ({ ...prev, ...p, page: undefined }), replace: true });

  useEffect(() => {
    const t = setTimeout(() => {
      if ((q || undefined) !== search.q || (loc || undefined) !== search.location) patch({ q: q || undefined, location: loc || undefined });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, loc]);

  const companies = useMemo(() => [...new Set(jobs.map((j) => j.company))].sort(), [jobs]);
  const skills = useMemo(() => [...new Set(jobs.flatMap((j) => j.skills))].sort().slice(0, 30), [jobs]);
  const hasProfile = !!profile?.onboarding_completed;

  const results = useMemo(() => {
    const term = search.q?.toLowerCase();
    const l = search.location?.toLowerCase();
    const modes = list(search.mode), types = list(search.type), levels = list(search.level), inds = list(search.industry), comps = list(search.company), sk = list(search.skills);
    const cutoff = search.posted ? Date.now() - search.posted * 86_400_000 : 0;
    const scored = jobs
      .map((j) => ({ job: j, match: matchJob(j, profile, resumeKw) }))
      .filter(({ job: j, match }) =>
        (!term || [j.title, j.company, j.description ?? "", ...j.skills].join(" ").toLowerCase().includes(term)) &&
        (!l || (j.location ?? "").toLowerCase().includes(l)) &&
        (!modes.length || (j.work_mode && modes.includes(j.work_mode))) &&
        (!types.length || (j.employment_type && types.includes(j.employment_type))) &&
        (!levels.length || (j.experience_level && levels.includes(j.experience_level))) &&
        (!inds.length || (j.industry && inds.includes(j.industry))) &&
        (!comps.length || comps.includes(j.company)) &&
        (!sk.length || sk.every((s) => j.skills.includes(s))) &&
        (!search.currency || j.salary_currency === search.currency) &&
        (!search.salaryMin || ((j.salary_max ?? j.salary_min) != null && (j.salary_max ?? j.salary_min)! * (YEAR[j.salary_period ?? "year"] ?? 1) >= search.salaryMin)) &&
        (!cutoff || new Date(j.posted_at).getTime() >= cutoff) &&
        (search.sponsorship !== "yes" || j.sponsorship === true) &&
        (!search.matchMin || (match.score ?? 0) >= search.matchMin),
      );
    const sort = search.sort ?? (resumeKw.length ? "match" : "relevance");
    const yearly = (j: typeof jobs[number]) => ((j.salary_max ?? j.salary_min) ?? -1) * (YEAR[j.salary_period ?? "year"] ?? 1);
    scored.sort((a, b) => {
      if (isExpired(a.job) !== isExpired(b.job)) return isExpired(a.job) ? 1 : -1;
      if (sort === "date") return +new Date(b.job.posted_at) - +new Date(a.job.posted_at);
      if (sort === "salary") return yearly(b.job) - yearly(a.job);
      if (sort === "match") return (b.match.score ?? -1) - (a.match.score ?? -1);
      const rel = (x: typeof a) => (x.match.score ?? 50) - (Date.now() - +new Date(x.job.posted_at)) / 86_400_000;
      return rel(b) - rel(a);
    });
    return scored;
  }, [jobs, profile, search, resumeKw]);

  const visible = results.slice(0, PAGE * (search.page ?? 1));
  const selectedId = search.job ?? visible[0]?.job.id;
  const selected = results.find((r) => r.job.id === selectedId)?.job ?? jobs.find((j) => j.id === selectedId);
  const similar = selected ? jobs.filter((j) => j.id !== selected.id && (j.industry === selected.industry || j.skills.some((s) => selected.skills.includes(s)))).slice(0, 3) : [];

  const select = (id: string) => {
    if (window.matchMedia("(max-width: 1023px)").matches) navigate({ to: "/app/jobs/$id", params: { id } });
    else navigate({ search: (prev) => ({ ...prev, job: id }), replace: true });
  };

  const chips = CHIP_FIELDS.filter((f) => search[f] != null && search[f] !== "");
  const clearAll = () => { setQ(""); setLoc(""); navigate({ search: { sort: search.sort }, replace: true }); };

  const { data: savedSearches } = useQuery({
    queryKey: ["saved-searches", user.id],
    queryFn: async () => (await supabase.from("saved_searches").select("*").order("created_at", { ascending: false })).data ?? [],
  });
  const saveSearch = async () => {
    const name = [search.q, search.location, search.mode].filter(Boolean).join(" · ") || "All jobs";
    const { job: _j, page: _p, ...params } = search;
    const { error } = await supabase.from("saved_searches").insert({ user_id: user.id, name, params });
    if (error) { toast.error("Couldn't save this search."); return; }
    toast.success(`Saved search "${name}"`);
    qc.invalidateQueries({ queryKey: ["saved-searches", user.id] });
  };

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold md:text-3xl">Find jobs</h1>
        {savedSearches && savedSearches.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" size="sm">Saved searches</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {savedSearches.map((s) => (
                <DropdownMenuItem key={s.id} onSelect={() => { const p = s.params as JobSearch; setQ(p.q ?? ""); setLoc(p.location ?? ""); navigate({ search: p }); }}>{s.name}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button variant="outline" size="sm" onClick={saveSearch}><BookmarkPlus /> Save search</Button>
      </div>

      {resumeKw.length > 0 ? (
        <p className="mb-4 rounded-xl bg-mint p-3 text-sm text-accent-foreground">
          Sorted by how many job-description keywords match your resume ({resumeKw.length} found: {resumeKw.slice(0, 8).join(", ")}{resumeKw.length > 8 ? "…" : ""}). Rule-based estimate.
        </p>
      ) : (
        <p className="mb-4 rounded-xl border border-border bg-card p-3 text-sm text-muted-foreground">
          Upload your resume in Resume Studio to see jobs matched to the keywords in it.
        </p>
      )}
      <div className="mb-4"><AiSuggestions userId={user.id} profileReady={hasProfile} /></div>

      <div className="grid gap-2 rounded-2xl border border-border bg-card p-3 shadow-card md:grid-cols-[1.4fr_1fr_auto]">
        <label className="relative">
          <span className="sr-only">Job title, keyword or company</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, keyword or company" className="h-11 pl-9 pr-10" />
          {q && <button onClick={() => setQ("")} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted-foreground" aria-label="Clear search"><X className="h-4 w-4" /></button>}
        </label>
        <label className="relative">
          <span className="sr-only">Location</span>
          <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Location" className="h-11 pl-9" />
        </label>
        <Button variant="outline" className="lg:hidden" onClick={() => setFiltersOpen(true)}><SlidersHorizontal /> Filters{chips.length ? ` (${chips.length})` : ""}</Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <p className="mr-2 text-sm text-muted-foreground" aria-live="polite">{results.length} {results.length === 1 ? "job" : "jobs"}</p>
        {chips.map((f) => (
          <button key={f} onClick={() => { if (f === "q") setQ(""); if (f === "location") setLoc(""); patch({ [f]: undefined }); }} className="inline-flex min-h-8 items-center gap-1 rounded-full bg-mint px-3 text-xs font-medium text-accent-foreground" aria-label={`Remove filter ${f}`}>
            {f === "salaryMin" ? `≥ ${search.salaryMin}` : f === "posted" ? `Past ${search.posted}d` : f === "matchMin" ? `Match ≥ ${search.matchMin}` : f === "sponsorship" ? "Sponsorship" : String(search[f]).replaceAll(",", ", ")}
            <X className="h-3 w-3" />
          </button>
        ))}
        {chips.length > 0 && <button onClick={clearAll} className="min-h-8 text-xs font-semibold text-primary">Clear all</button>}
        <label className="ml-auto flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Sort</span>
          <select value={search.sort ?? (resumeKw.length ? "match" : "relevance")} onChange={(e) => patch({ sort: e.target.value as JobSearch["sort"] })} className="h-10 rounded-md border border-input bg-background px-2 text-sm">
            <option value="relevance">Relevance</option><option value="date">Newest</option><option value="salary">Salary</option>{hasProfile && <option value="match">Match</option>}
          </select>
        </label>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)_minmax(0,1.15fr)]">
        <aside className="hidden lg:block"><div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2"><JobFilters search={search} patch={patch} companies={companies} skills={skills} hasProfile={hasProfile} /></div></aside>
        <section aria-label="Results" className="space-y-3">
          {!hasProfile && (
            <p className="rounded-xl bg-mint p-3 text-sm text-accent-foreground">Finish your profile to see match scores for every job.</p>
          )}
          {visible.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center">
              <p className="font-semibold">No jobs match these filters</p>
              <p className="mt-1 text-sm text-muted-foreground">Try removing a filter or broadening your search.</p>
              {chips.length > 0 && <Button variant="outline" className="mt-4" onClick={clearAll}>Clear all filters</Button>}
            </div>
          ) : (
            visible.map(({ job, match }) => (
              <JobCard key={job.id} job={job} match={hasProfile ? match : null} saved={savedSet.has(job.id)} selected={job.id === selectedId} onSelect={() => select(job.id)} onToggleSave={() => toggle.mutate({ jobId: job.id, saved: savedSet.has(job.id) })} />
            ))
          )}
          {visible.length < results.length && (
            <Button variant="outline" className="w-full" onClick={() => navigate({ search: (p) => ({ ...p, page: (p.page ?? 1) + 1 }), replace: true })}>Show more ({results.length - visible.length} remaining)</Button>
          )}
        </section>
        <section aria-label="Job details" className="hidden lg:block">
          {selected && (
            <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-card">
              <JobDetail job={selected} profile={profile} userId={user.id} saved={savedSet.has(selected.id)} similar={similar} onSelectSimilar={select} />
            </div>
          )}
        </section>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" className="w-[320px] overflow-y-auto">
          <SheetHeader><SheetTitle>Filters</SheetTitle></SheetHeader>
          <div className="px-4 pb-6"><JobFilters search={search} patch={patch} companies={companies} skills={skills} hasProfile={hasProfile} /></div>
          <div className="sticky bottom-0 flex gap-2 border-t border-border bg-background p-4">
            <Button variant="outline" className="flex-1" onClick={clearAll}>Clear all</Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>Show {results.length} jobs</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
