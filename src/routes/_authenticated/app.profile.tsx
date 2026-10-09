import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/app/AppShell";
import { EMPLOYMENT, EXPERIENCE, WORK_MODES, labelFor } from "@/components/app/FormBits";
import { profileQuery } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/app/profile")({
  head: () => ({ meta: [{ title: "Profile — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery(context.user.id)),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const { data: p } = useSuspenseQuery(profileQuery(user.id));
  const rows: [string, string | null | undefined][] = [
    ["Name", p?.full_name], ["Email", user.email], ["Location", p?.location],
    ["Headline", p?.headline], ["LinkedIn", p?.linkedin_url], ["Portfolio", p?.portfolio_url],
    ["Target roles", p?.target_roles.join(", ")], ["Industries", p?.industries.join(", ")],
    ["Experience", p?.experience_level ? labelFor(EXPERIENCE, p.experience_level) : null],
    ["Years of experience", p?.years_experience?.toString()],
    ["Employment types", p?.employment_types.map((v) => labelFor(EMPLOYMENT, v)).join(", ")],
    ["Preferred locations", p?.preferred_locations.join(", ")],
    ["Work modes", p?.work_modes.map((v) => labelFor(WORK_MODES, v)).join(", ")],
    ["Salary", p?.salary_min != null ? `${p.salary_currency} ${p.salary_min.toLocaleString()}${p.salary_max ? `–${p.salary_max.toLocaleString()}` : "+"} / ${p.salary_period}` : null],
    ["Work authorization", p?.work_authorization],
    ["Sponsorship", p?.needs_sponsorship == null ? null : p.needs_sponsorship ? "Needed" : "Not needed"],
    ["Skills", p?.skills.join(", ")],
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Your profile" description="This information powers your job matches." actions={<Button asChild><Link to="/onboarding"><Pencil /> Edit preferences</Link></Button>} />
      <Card>
        <dl className="divide-y divide-border text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium break-words">{v || <span className="font-normal text-muted-foreground">Not provided</span>}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
