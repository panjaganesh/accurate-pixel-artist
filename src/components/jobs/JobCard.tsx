import { Bookmark, BookmarkCheck, MapPin } from "lucide-react";
import { MatchRing } from "@/components/site/DashboardPreview";
import { formatSalary, initials, isExpired, postedAgo, type Job, type Match } from "@/lib/jobs";
import { EMPLOYMENT, WORK_MODES, labelFor } from "@/components/app/FormBits";
import { cn } from "@/lib/utils";

export function CompanyBadge({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-xl bg-mint font-bold text-accent-foreground", size === "lg" ? "h-14 w-14 text-base" : "h-11 w-11 text-xs")} aria-hidden>
      {initials(name)}
    </div>
  );
}

export function JobCard({ job, match, saved, selected, onSelect, onToggleSave }: {
  job: Job; match: Match | null; saved: boolean; selected?: boolean; onSelect: () => void; onToggleSave: () => void;
}) {
  const salary = formatSalary(job);
  const expired = isExpired(job);
  return (
    <article
      className={cn(
        "group relative flex gap-3 rounded-2xl border bg-card p-4 transition",
        selected ? "border-primary ring-1 ring-primary/40" : "border-border hover:border-primary/40",
        expired && "opacity-70",
      )}
    >
      <CompanyBadge name={job.company} />
      <div className="min-w-0 flex-1">
        <button onClick={onSelect} className="text-left after:absolute after:inset-0" aria-current={selected ? "true" : undefined}>
          <h3 className="font-semibold leading-snug">{job.title}</h3>
        </button>
        <p className="text-sm text-muted-foreground">{job.company}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location ?? "Location not listed"}</span>
          {job.work_mode && <span>· {labelFor(WORK_MODES, job.work_mode)}</span>}
          {job.employment_type && <span>· {labelFor(EMPLOYMENT, job.employment_type)}</span>}
        </p>
        <p className="mt-1 text-xs">
          <span className="font-medium">{salary ?? <span className="text-muted-foreground">Salary not listed</span>}</span>
          <span className="text-muted-foreground"> · {postedAgo(job.posted_at)}</span>
          {expired && <span className="ml-2 rounded bg-destructive/10 px-1.5 py-0.5 text-destructive">Expired</span>}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {job.skills.slice(0, 4).map((s) => (
            <span key={s} className={cn("rounded-md px-1.5 py-0.5 text-[11px]", match?.matchedSkills.includes(s) ? "bg-mint text-accent-foreground" : "bg-muted text-muted-foreground")}>{s}</span>
          ))}
        </div>
      </div>
      <div className="relative z-10 flex flex-col items-end justify-between gap-2">
        {match?.score != null ? <MatchRing value={match.score} size={40} /> : <span className="text-[11px] text-muted-foreground">No score</span>}
        <button onClick={onToggleSave} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted" aria-label={saved ? `Unsave ${job.title}` : `Save ${job.title}`} aria-pressed={saved}>
          {saved ? <BookmarkCheck className="h-5 w-5 text-primary" /> : <Bookmark className="h-5 w-5 text-muted-foreground" />}
        </button>
      </div>
    </article>
  );
}
