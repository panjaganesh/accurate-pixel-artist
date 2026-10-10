import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Bookmark, BookmarkCheck, CheckCircle2, ExternalLink, Flag, HelpCircle, MessageCircle, FileText, XCircle, ListPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MatchRing } from "@/components/site/DashboardPreview";
import { EMPLOYMENT, EXPERIENCE, WORK_MODES, labelFor } from "@/components/app/FormBits";
import { formatSalary, isExpired, matchJob, postedAgo, type Job } from "@/lib/jobs";
import type { Profile } from "@/lib/auth";
import { CompanyBadge } from "./JobCard";
import { useToggleSave, useTrackJob } from "./useJobActions";

export function JobDetail({ job, profile, userId, saved, similar, onSelectSimilar }: {
  job: Job; profile: Profile | null | undefined; userId: string; saved: boolean; similar: Job[]; onSelectSimilar: (id: string) => void;
}) {
  const m = matchJob(job, profile);
  const toggle = useToggleSave(userId);
  const track = useTrackJob(userId);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const expired = isExpired(job);
  const salary = formatSalary(job);

  const openSource = () => {
    if (job.source_url) window.open(job.source_url, "_blank", "noopener,noreferrer");
    setConfirmOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <CompanyBadge name={job.company} size="lg" />
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight">{job.title}</h2>
          <p className="text-muted-foreground">{job.company} · {job.location ?? "Location not listed"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {[job.work_mode && labelFor(WORK_MODES, job.work_mode), job.employment_type && labelFor(EMPLOYMENT, job.employment_type), job.experience_level && labelFor(EXPERIENCE, job.experience_level)].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>

      {expired && (
        <p className="flex gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" />This listing has expired and may no longer accept applications.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={openSource} disabled={expired}><ExternalLink /> Apply</Button>
        <Button variant="outline" onClick={() => toggle.mutate({ jobId: job.id, saved })} aria-pressed={saved}>
          {saved ? <><BookmarkCheck /> Saved</> : <><Bookmark /> Save</>}
        </Button>
        <Button variant="outline" onClick={() => track.mutate({ job, status: "preparing" })}><ListPlus /> Track</Button>
        <Button variant="ghost" asChild><Link to="/app/resumes/$jobId" params={{ jobId: job.id }}><FileText /> Tailor resume</Link></Button>
        <Button variant="ghost" asChild><Link to="/app/$section" params={{ section: "copilot" }}><MessageCircle /> Ask Copilot</Link></Button>
      </div>

      <section className="rounded-2xl border border-border bg-app p-5">
        <div className="flex items-center gap-4">
          {m.score != null ? <MatchRing value={m.score} size={56} /> : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted"><HelpCircle className="h-5 w-5 text-muted-foreground" /></div>}
          <div>
            <p className="font-semibold">{m.score != null ? `Estimated fit: ${m.score}/100` : "Not enough data to estimate fit"}</p>
            <p className="text-xs text-muted-foreground">Rule-based estimate from your profile — not a prediction of getting an offer.</p>
          </div>
        </div>
        <p className="mt-4 text-sm">{m.explanation}</p>
        {m.blockers.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm text-destructive">{m.blockers.map((b) => <li key={b} className="flex gap-2"><XCircle className="h-4 w-4 shrink-0" />{b}</li>)}</ul>
        )}
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div><p className="font-medium">Matched skills</p><p className="text-muted-foreground">{m.matchedSkills.join(", ") || "None yet"}</p></div>
          <div><p className="font-medium">Missing or uncertain</p><p className="text-muted-foreground">{m.missingSkills.join(", ") || "None"}</p></div>
          <div><p className="font-medium">Experience</p><p className="text-muted-foreground">{m.experience}</p></div>
          <div><p className="font-medium">Location</p><p className="text-muted-foreground">{m.location}</p></div>
        </div>
        {m.unknowns.length > 0 && <p className="mt-4 text-xs text-muted-foreground">Unknown: {m.unknowns.join(" · ")}</p>}
        {m.completenessCaveat && <p className="mt-2 text-xs text-muted-foreground">Your profile is incomplete, so this estimate is less reliable. <Link to="/onboarding" className="text-primary underline">Add details</Link></p>}
      </section>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Salary</dt><dd className="font-medium">{salary ?? "Not listed"}</dd></div>
        <div><dt className="text-muted-foreground">Posted</dt><dd className="font-medium">{postedAgo(job.posted_at)}</dd></div>
        <div><dt className="text-muted-foreground">Sponsorship</dt><dd className="font-medium">{job.sponsorship == null ? "Not stated" : job.sponsorship ? "Available" : "Not available"}</dd></div>
        <div><dt className="text-muted-foreground">Source</dt><dd className="font-medium">{job.source_name ?? "Unknown"}{!job.source_url && <span className="font-normal text-muted-foreground"> (link unavailable)</span>}</dd></div>
      </dl>

      {job.description && <Section title="Overview"><p>{job.description}</p></Section>}
      <ListSection title="Responsibilities" items={job.responsibilities} />
      <ListSection title="Required qualifications" items={job.required_quals} />
      <ListSection title="Preferred qualifications" items={job.preferred_quals} />
      <ListSection title="Benefits" items={job.benefits} />
      {job.is_demo && <p className="text-xs text-muted-foreground">Demo listing for illustration — company is fictional.</p>}

      {similar.length > 0 && (
        <Section title="Similar jobs">
          <ul className="space-y-1">
            {similar.map((s) => (
              <li key={s.id}><button onClick={() => onSelectSimilar(s.id)} className="min-h-11 w-full rounded-lg px-2 text-left hover:bg-muted"><span className="font-medium">{s.title}</span> <span className="text-muted-foreground">· {s.company}</span></button></li>
            ))}
          </ul>
        </Section>
      )}

      <button onClick={() => setReportOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><Flag className="h-4 w-4" /> Report this listing</button>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Did you submit your application?</DialogTitle>
            <DialogDescription>
              {job.source_url ? "We opened the employer's page in a new tab." : "The original application link isn't available for this listing."} We'll only mark it Applied once you confirm.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setConfirmOpen(false); track.mutate({ job, status: "preparing" }); }}>Not yet — track as Preparing</Button>
            <Button onClick={() => { setConfirmOpen(false); track.mutate({ job, status: "applied" }); }}><CheckCircle2 /> Yes, I applied</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReportDialog open={reportOpen} onOpenChange={setReportOpen} jobId={job.id} userId={userId} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><h3 className="mb-2 font-semibold">{title}</h3><div className="text-sm leading-relaxed text-muted-foreground">{children}</div></section>;
}
function ListSection({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return <Section title={title}><ul className="list-disc space-y-1 pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul></Section>;
}

function ReportDialog({ open, onOpenChange, jobId, userId }: { open: boolean; onOpenChange: (o: boolean) => void; jobId: string; userId: string }) {
  const [reason, setReason] = useState("expired");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Report listing</DialogTitle><DialogDescription>Help us keep listings accurate.</DialogDescription></DialogHeader>
        <label className="text-sm font-medium" htmlFor="reason">Reason</label>
        <select id="reason" value={reason} onChange={(e) => setReason(e.target.value)} className="h-11 rounded-md border border-input bg-background px-3 text-sm">
          <option value="expired">No longer available</option>
          <option value="inaccurate">Inaccurate details</option>
          <option value="scam">Suspicious or scam</option>
          <option value="other">Other</option>
        </select>
        <Textarea value={details} maxLength={1000} onChange={(e) => setDetails(e.target.value)} placeholder="Optional details" />
        <DialogFooter>
          <Button disabled={busy} onClick={async () => {
            setBusy(true);
            const { error } = await supabase.from("job_reports").insert({ job_id: jobId, user_id: userId, reason, details: details.trim() || null });
            setBusy(false);
            if (error) { toast.error("Couldn't send your report."); return; }
            toast.success("Thanks — we'll review this listing.");
            onOpenChange(false);
          }}>Submit report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
