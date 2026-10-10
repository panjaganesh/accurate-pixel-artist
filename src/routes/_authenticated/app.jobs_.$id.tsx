import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { JobDetail } from "@/components/jobs/JobDetail";
import { useSavedSet } from "@/components/jobs/useJobActions";
import { profileQuery } from "@/lib/auth";
import { jobsQuery, savedJobsQuery } from "@/lib/jobs";

export const Route = createFileRoute("/_authenticated/app/jobs_/$id")({
  loader: async ({ context, params }) => {
    const [jobs] = await Promise.all([
      context.queryClient.ensureQueryData(jobsQuery),
      context.queryClient.ensureQueryData(profileQuery(context.user.id)),
      context.queryClient.ensureQueryData(savedJobsQuery(context.user.id)),
    ]);
    const job = jobs.find((j) => j.id === params.id);
    if (!job) throw notFound();
    return { title: `${job.title} at ${job.company}` };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? "Job not found"} — CareerPilot` }, { name: "robots", content: "noindex" }] }),
  notFoundComponent: JobMissing,
  component: JobPage,
});

function JobMissing() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-10 text-center">
      <p className="font-semibold">This job isn't available</p>
      <p className="mt-1 text-sm text-muted-foreground">It may have been removed by the source.</p>
      <Link to="/app/jobs" className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary">Back to job search</Link>
    </div>
  );
}

function JobPage() {
  const { user } = Route.useRouteContext();
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: jobs } = useSuspenseQuery(jobsQuery);
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const saved = useSavedSet(user.id);
  const job = jobs.find((j) => j.id === id)!;
  const similar = jobs.filter((j) => j.id !== job.id && (j.industry === job.industry || j.skills.some((s) => job.skills.includes(s)))).slice(0, 3);
  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/app/jobs" className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All jobs</Link>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <JobDetail job={job} profile={profile} userId={user.id} saved={saved.has(job.id)} similar={similar} onSelectSimilar={(sid) => navigate({ to: "/app/jobs/$id", params: { id: sid } })} />
      </div>
    </div>
  );
}
