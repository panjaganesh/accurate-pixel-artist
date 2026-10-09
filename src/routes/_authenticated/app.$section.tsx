import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Hammer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/app/AppShell";

const SECTIONS: Record<string, { title: string; body: string }> = {
  jobs: { title: "Find Jobs", body: "Job search with filters, explained matching and job details is being built in the next phase." },
  saved: { title: "Saved Jobs", body: "Jobs you save will be listed here with notes and sorting." },
  applications: { title: "Applications", body: "List and board views of every application, with interviews and follow-ups." },
  resumes: { title: "Resume Studio", body: "Upload, edit, tailor and export resume versions." },
  copilot: { title: "CareerGuide Copilot", body: "Your AI career assistant with saved conversations." },
  connections: { title: "Connections", body: "Organize contacts and draft outreach messages." },
  alerts: { title: "Job Alerts", body: "Save searches and choose how often you hear about new matches." },
  settings: { title: "Settings", body: "Account, notification and privacy settings." },
  billing: { title: "Billing", body: "Manage your plan and payment details." },
};

export const Route = createFileRoute("/_authenticated/app/$section")({
  loader: ({ params }) => {
    if (!SECTIONS[params.section]) throw notFound();
    return { section: params.section };
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData ? SECTIONS[loaderData.section]!.title : "Not found"} — CareerPilot` }, { name: "robots", content: "noindex" }] }),
  component: SectionPage,
});

function SectionPage() {
  const { section } = Route.useLoaderData();
  const s = SECTIONS[section]!;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={s.title} />
      <Card className="flex flex-col items-center py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint"><Hammer className="h-5 w-5 text-primary" /></div>
        <p className="mt-4 font-semibold">Coming in an upcoming phase</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">{s.body}</p>
        <Button variant="outline" className="mt-6" asChild><Link to="/app/dashboard">Back to dashboard</Link></Button>
      </Card>
    </div>
  );
}
