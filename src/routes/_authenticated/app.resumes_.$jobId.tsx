import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Printer, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { jobsQuery } from "@/lib/jobs";
import { tailorResume, type TailoredResume } from "@/lib/resumes.functions";
import { baseResumeQuery } from "./app.resumes";

const tailoredQuery = (uid: string, jobId: string) => queryOptions({
  queryKey: ["tailored_resume", uid, jobId],
  queryFn: async () => {
    const { data, error } = await supabase.from("tailored_resumes").select("content,created_at").eq("user_id", uid).eq("job_id", jobId).maybeSingle();
    if (error) throw error;
    return data ? { resume: data.content as unknown as TailoredResume, created_at: data.created_at } : null;
  },
});

export const Route = createFileRoute("/_authenticated/app/resumes_/$jobId")({
  loader: async ({ context, params }) => {
    const [jobs] = await Promise.all([
      context.queryClient.ensureQueryData(jobsQuery),
      context.queryClient.ensureQueryData(tailoredQuery(context.user.id, params.jobId)),
      context.queryClient.ensureQueryData(baseResumeQuery(context.user.id)),
    ]);
    const job = jobs.find((j) => j.id === params.jobId);
    if (!job) throw notFound();
    return { title: `Resume for ${job.title}` };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? "Tailored resume"} — CareerPilot` }, { name: "robots", content: "noindex" }] }),
  component: TailorPage,
});

function TailorPage() {
  const { user } = Route.useRouteContext();
  const { jobId } = Route.useParams();
  const qc = useQueryClient();
  const { data: jobs } = useSuspenseQuery(jobsQuery);
  const { data: saved } = useSuspenseQuery(tailoredQuery(user.id, jobId));
  const { data: base } = useSuspenseQuery(baseResumeQuery(user.id));
  const job = jobs.find((j) => j.id === jobId)!;
  const tailor = useServerFn(tailorResume);
  const gen = useMutation({
    mutationFn: async () => {
      const r = await tailor({ data: { jobId } });
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tailored_resume", user.id, jobId] });
      qc.invalidateQueries({ queryKey: ["tailored_resumes", user.id] });
      toast.success("Tailored resume ready — please review it before sending.");
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const hasBase = (base?.content?.trim().length ?? 0) >= 100;
  const r = saved?.resume;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to="/app/jobs/$id" params={{ id: jobId }} className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> {job.title} · {job.company}</Link>
        <div className="flex gap-2">
          {r && <Button variant="outline" onClick={() => window.print()}><Printer /> Save as PDF</Button>}
          {hasBase && <Button onClick={() => gen.mutate()} disabled={gen.isPending}>{r ? <RefreshCw /> : <Sparkles />} {gen.isPending ? "Tailoring…" : r ? "Regenerate" : "Tailor with AI"}</Button>}
        </div>
      </div>

      {!hasBase && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center print:hidden">
          <p className="font-semibold">Add your current resume first</p>
          <p className="mt-1 text-sm text-muted-foreground">The AI only uses what's in your real resume, so it needs that to start.</p>
          <Button asChild className="mt-4"><Link to="/app/resumes">Go to Resume Studio</Link></Button>
        </div>
      )}
      {hasBase && !r && !gen.isPending && (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Press “Tailor with AI” to create a version of your resume for this job.</div>
      )}
      {gen.isPending && !r && <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Writing your tailored resume… this can take up to a minute.</div>}

      {r && (
        <>
          <div className="mb-4 grid gap-3 rounded-2xl border border-border bg-card p-5 text-sm sm:grid-cols-2 print:hidden">
            <div><p className="font-semibold">Matches this job</p><p className="mt-1 text-muted-foreground">{r.matched_keywords.join(", ") || "—"}</p></div>
            <div><p className="font-semibold">Not in your resume</p><p className="mt-1 text-muted-foreground">{r.missing_keywords.join(", ") || "—"}</p><p className="mt-1 text-xs text-muted-foreground">Only add these if they're genuinely true for you.</p></div>
          </div>
          <article className="rounded-2xl border border-border bg-card p-8 shadow-card print:border-0 print:p-0 print:shadow-none">
            <header className="border-b border-border pb-4">
              <h1 className="text-2xl font-semibold">{r.name}</h1>
              <p className="text-primary">{r.headline}</p>
              {r.contact && <p className="mt-1 text-sm text-muted-foreground">{r.contact}</p>}
            </header>
            <p className="mt-4 text-sm leading-relaxed">{r.summary}</p>
            {r.skills.length > 0 && <Section title="Skills"><p className="text-sm">{r.skills.join(" · ")}</p></Section>}
            {r.experience.length > 0 && (
              <Section title="Experience">
                <div className="space-y-4">
                  {r.experience.map((x, i) => (
                    <div key={i}>
                      <div className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-semibold">{x.title} — {x.company}</span><span className="text-muted-foreground">{x.dates}</span></div>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{x.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>
                    </div>
                  ))}
                </div>
              </Section>
            )}
            {r.education.length > 0 && <Section title="Education"><ul className="space-y-1 text-sm">{r.education.map((e, i) => <li key={i}>{e}</li>)}</ul></Section>}
          </article>
          <p className="mt-3 text-xs text-muted-foreground print:hidden">AI-written from your resume on {new Date(saved!.created_at).toLocaleString()}. Check every line before you send it.</p>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mt-5"><h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h2>{children}</section>;
}
