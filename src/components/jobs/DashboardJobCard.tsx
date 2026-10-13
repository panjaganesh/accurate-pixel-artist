import { Link } from "@tanstack/react-router";
import { Bookmark, BriefcaseBusiness, MapPin, House, ArrowUpRight, FileText, Check, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatSalary, initials, postedAgo, type Job, type Match } from "@/lib/jobs";

export function DashboardJobCard({ job, match, saved, saving, onSave }: { job: Job; match: Match; saved: boolean; saving: boolean; onSave: () => void }) {
  const salary = formatSalary(job);
  return (
    <article className="grid overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-[minmax(0,1fr)_148px]">
      <div className="min-w-0 p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border bg-mint font-display text-xl font-bold text-accent-foreground" aria-hidden="true">{initials(job.company)}</div>
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded bg-mint px-2 py-1 text-[11px] font-medium text-accent-foreground">{postedAgo(job.posted_at)}</span>
            <h2 className="mt-2 break-words text-lg font-bold leading-snug"><Link to="/app/jobs/$id" params={{ id: job.id }} className="hover:text-primary">{job.title}</Link></h2>
            <p className="mt-1 break-words text-sm text-muted-foreground">{job.company}{job.industry ? ` · ${job.industry}` : ""}</p>
          </div>
        </div>
        <div className="my-4 grid gap-x-4 gap-y-2 border-y border-border py-3 text-xs sm:grid-cols-2">
          <p className="flex items-start gap-2"><MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />{job.location || "United States"}</p>
          <p className="flex items-center gap-2 capitalize"><BriefcaseBusiness className="h-4 w-4 text-muted-foreground" />{job.employment_type?.replaceAll("_", " ") || "Type not listed"}</p>
          <p className="flex items-center gap-2 capitalize"><House className="h-4 w-4 text-muted-foreground" />{job.work_mode || "Work mode not listed"}</p>
          <p className="flex items-center gap-2 capitalize"><DollarSign className="h-4 w-4 text-muted-foreground" />{salary || (job.experience_level ? `${job.experience_level} level` : "Salary not listed")}</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-[11px] text-muted-foreground">{job.source_name || "Job listing"}</span>
          <Button size="icon" variant="ghost" className="h-9 w-9 rounded-full" onClick={onSave} disabled={saving} aria-label={saved ? `Unsave ${job.title}` : `Save ${job.title}`} title={saved ? "Remove from saved jobs" : "Save job"}><Bookmark className={saved ? "fill-primary text-primary" : ""} /></Button>
          <Button asChild size="sm" variant="secondary" className="rounded-full"><Link to="/app/resumes/$jobId" params={{ jobId: job.id }}><FileText /> Tailor resume</Link></Button>
          <Button asChild size="sm" className="rounded-full"><Link to="/app/jobs/$id" params={{ id: job.id }}>View job <ArrowUpRight /></Link></Button>
        </div>
      </div>
      <div className="m-1 flex flex-col items-center justify-center rounded-md bg-match-panel px-3 py-5 text-match-foreground">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true"><circle cx="40" cy="40" r="35" fill="none" stroke="currentColor" strokeWidth="2" className="text-match-foreground/20" /><circle cx="40" cy="40" r="35" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={`${(match.score ?? 0) * 2.2} 220`} className="text-match-ring" /></svg>
          <span className="text-2xl font-bold">{match.score == null ? "—" : <>{match.score}<span className="text-sm">%</span></>}</span>
        </div>
        <p className="mt-3 text-xs font-bold uppercase">{match.blockers.length ? "Check eligibility" : match.score == null ? "Add your resume" : match.score >= 80 ? "Strong match" : match.score >= 60 ? "Good match" : "Potential match"}</p>
        <p className="mt-2 text-center text-[10px] text-match-foreground/70">Rule-based estimate</p>
        <div className="mt-4 w-full space-y-2 border-t border-match-foreground/20 pt-3 text-[10px]">
          {match.matchedSkills.slice(0, 2).map((skill) => <p key={skill} className="flex items-center gap-1"><Check className="h-3 w-3 shrink-0" />{skill}</p>)}
          {!match.matchedSkills.length && <p className="text-center text-match-foreground/70">{match.score == null ? "Complete your profile" : "Review skills & requirements"}</p>}
        </div>
      </div>
    </article>
  );
}