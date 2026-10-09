import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout, PageIntro } from "@/components/site/SiteLayout";
import { posts } from "@/lib/content";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Resources & blog — CareerPilot" },
      { name: "description", content: "Practical guides for reading job posts, tailoring resumes and running a calmer search." },
      { property: "og:title", content: "Resources & blog — CareerPilot" },
      { property: "og:description", content: "Practical guides for reading job posts, tailoring resumes and running a calmer search." },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageIntro eyebrow="Resources" title="Guides for a better job search" />
      <section className="container-site grid gap-6 py-16 md:grid-cols-3">
        {posts.map((p) => (
          <Link key={p.slug} to="/blog/$slug" params={{ slug: p.slug }} className="rounded-2xl border border-border bg-card p-6 shadow-card transition hover:border-primary/40">
            <p className="text-xs text-muted-foreground">{new Date(p.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} · {p.readTime}</p>
            <h2 className="mt-3 text-lg font-semibold">{p.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{p.excerpt}</p>
          </Link>
        ))}
      </section>
    </SiteLayout>
  ),
});
