import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageIntro } from "@/components/site/SiteLayout";
import { DashboardPreview } from "@/components/site/DashboardPreview";
import { FinalCta } from "@/components/site/Blocks";
import { features } from "@/lib/content";

export const Route = createFileRoute("/features/$slug")({
  loader: ({ params }) => {
    const feature = features.find((f) => f.slug === params.slug);
    if (!feature) throw notFound();
    return { slug: feature.slug };
  },
  head: ({ loaderData }) => {
    const f = features.find((x) => x.slug === loaderData?.slug);
    if (!f) return { meta: [{ title: "Feature not found — CareerPilot" }, { name: "robots", content: "noindex" }] };
    const title = `${f.name} — CareerPilot`;
    return {
      meta: [
        { title },
        { name: "description", content: f.summary },
        { property: "og:title", content: title },
        { property: "og:description", content: f.summary },
      ],
    };
  },
  component: FeaturePage,
});

function FeaturePage() {
  const { slug } = Route.useLoaderData();
  const f = features.find((x) => x.slug === slug)!;
  return (
    <SiteLayout>
      <PageIntro eyebrow={f.name} title={f.tagline}>{f.summary}</PageIntro>
      <section className="container-site grid gap-12 py-20 lg:grid-cols-2">
        <div className="space-y-6">
          {f.points.map((p) => (
            <div key={p.title} className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <h3 className="font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p.body}</p>
            </div>
          ))}
          {f.boundary && (
            <p className="flex gap-2 rounded-xl bg-mint p-4 text-sm text-accent-foreground"><Info className="h-4 w-4 shrink-0" />{f.boundary}</p>
          )}
          <Button size="lg" asChild><Link to="/signup">Try {f.name} free <ArrowRight /></Link></Button>
        </div>
        <DashboardPreview />
      </section>
      <FinalCta />
    </SiteLayout>
  );
}
