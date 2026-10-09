import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({
  q: z.string().optional(),
  location: z.string().optional(),
  mode: z.string().optional(),
});

export const Route = createFileRoute("/signup")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Create your account — CareerPilot" },
      { name: "description", content: "Create a free CareerPilot account to see explained job matches." },
      { property: "og:title", content: "Create your account — CareerPilot" },
      { property: "og:description", content: "Create a free CareerPilot account to see explained job matches." },
    ],
  }),
  component: Signup,
});

function Signup() {
  const s = Route.useSearch();
  const hasSearch = s.q || s.location || s.mode;
  return (
    <SiteLayout>
      <section className="container-site flex max-w-md flex-col py-20">
        <h1 className="text-3xl font-bold">Create your account</h1>
        {hasSearch && (
          <p className="mt-3 rounded-xl bg-mint p-3 text-sm text-accent-foreground">
            We'll keep your search: {[s.q, s.location, s.mode].filter(Boolean).join(" · ")}
          </p>
        )}
        <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground shadow-card">
          Account creation is being connected in the next build phase. Sign-up, onboarding and the job browser will open here.
        </div>
        <Button variant="outline" className="mt-6" asChild><Link to="/">Back to home</Link></Button>
      </section>
    </SiteLayout>
  );
}
