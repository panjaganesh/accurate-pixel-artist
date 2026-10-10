import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { generateAiSuggestions, type AiSuggestion } from "@/lib/ai-suggestions.functions";
import { jobsQuery } from "@/lib/jobs";
import { cn } from "@/lib/utils";

const FIT_STYLE: Record<AiSuggestion["fit"], string> = {
  strong: "bg-mint text-accent-foreground",
  good: "bg-secondary text-secondary-foreground",
  stretch: "bg-muted text-muted-foreground",
};

export function AiSuggestions({ userId, profileReady, compact }: { userId: string; profileReady: boolean; compact?: boolean }) {
  const qc = useQueryClient();
  const generate = useServerFn(generateAiSuggestions);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: jobs } = useQuery(jobsQuery);
  const { data: saved } = useQuery({
    queryKey: ["ai-suggestions", userId],
    queryFn: async () => (await supabase.from("ai_job_suggestions").select("*").eq("user_id", userId).maybeSingle()).data,
  });
  const suggestions = (saved?.suggestions as AiSuggestion[] | undefined) ?? [];

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await generate();
      if ("error" in r) setError(r.error);
      else qc.invalidateQueries({ queryKey: ["ai-suggestions", userId] });
    } catch {
      setError("AI suggestions couldn't be generated right now. Please try again later.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-primary/25 bg-card p-6 shadow-card" aria-label="AI job suggestions">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-primary" /> AI-suggested jobs</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            AI-powered picks from your profile details. Suggestions can be wrong — check the evidence. Not a prediction of being hired.
          </p>
        </div>
        <Button size="sm" variant={suggestions.length ? "outline" : "default"} onClick={run} disabled={busy || !profileReady}>
          {busy ? <><Loader2 className="animate-spin" /> Thinking…</> : suggestions.length ? <><RefreshCw /> Refresh</> : <><Sparkles /> Get suggestions</>}
        </Button>
      </div>

      {!profileReady && <p className="mt-4 text-sm text-muted-foreground">Finish your profile so the AI has details to work with. <Link to="/onboarding" className="text-primary underline">Complete setup</Link></p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {busy && !suggestions.length && <div className="mt-4 space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />)}</div>}

      {suggestions.length > 0 && (
        <>
          {saved?.summary && <p className="mt-4 text-sm">{saved.summary}</p>}
          <ul className={cn("mt-4 grid gap-3", !compact && "md:grid-cols-2")}>
            {suggestions.map((s) => {
              const job = jobs?.find((j) => j.id === s.job_id);
              if (!job) return null;
              return (
                <li key={s.job_id} className="rounded-xl border border-border p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link to="/app/jobs" search={{ job: job.id }} className="font-semibold hover:underline">{job.title}</Link>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold capitalize", FIT_STYLE[s.fit])}>{s.fit} fit</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{job.company} · {job.location}</p>
                  <p className="mt-2 text-sm">{s.reason}</p>
                  {!compact && (
                    <details className="mt-2 text-xs text-muted-foreground">
                      <summary className="cursor-pointer py-1 font-medium text-foreground">Evidence & gaps</summary>
                      {s.evidence_profile.length > 0 && <p className="mt-1"><span className="font-medium">From your profile:</span> {s.evidence_profile.join("; ")}</p>}
                      {s.evidence_job.length > 0 && <p className="mt-1"><span className="font-medium">From the job:</span> {s.evidence_job.join("; ")}</p>}
                      {s.gaps.length > 0 && <p className="mt-1"><span className="font-medium">Gaps / unknown:</span> {s.gaps.join("; ")}</p>}
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
          {saved?.created_at && <p className="mt-3 text-xs text-muted-foreground">Generated {new Date(saved.created_at).toLocaleString()}</p>}
        </>
      )}
      {!busy && !error && profileReady && !suggestions.length && <p className="mt-4 text-sm text-muted-foreground">Click "Get suggestions" to have AI pick roles that fit your profile.</p>}
    </section>
  );
}
