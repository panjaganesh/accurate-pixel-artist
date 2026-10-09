import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — CareerPilot" },
      { name: "description", content: "Sign in to your CareerPilot account." },
      { property: "og:title", content: "Sign in — CareerPilot" },
      { property: "og:description", content: "Sign in to your CareerPilot account." },
    ],
  }),
  component: () => (
    <SiteLayout>
      <section className="container-site flex max-w-md flex-col py-20">
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <div className="mt-6 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground shadow-card">
          Sign-in is being connected in the next build phase.
        </div>
        <Button variant="outline" className="mt-6" asChild><Link to="/signup">Create an account instead</Link></Button>
      </section>
    </SiteLayout>
  ),
});
