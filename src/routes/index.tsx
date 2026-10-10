import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Search, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SiteLayout } from "@/components/site/SiteLayout";
import { DashboardPreview } from "@/components/site/DashboardPreview";
import { FaqList, FinalCta, PricingCards, Testimonials } from "@/components/site/Blocks";
import { features, trackerFeature, workflow } from "@/lib/content";
import { useUser } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CareerPilot — Find fitting jobs faster with AI" },
      { name: "description", content: "Explained job matches, honest resume tailoring and a calm application tracker in one place." },
      { property: "og:title", content: "CareerPilot — Find fitting jobs faster with AI" },
      { property: "og:description", content: "Explained job matches, honest resume tailoring and a calm application tracker in one place." },
    ],
  }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const { data: user } = useUser();
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [mode, setMode] = useState("any");
  const all = features;

  return (
    <SiteLayout>
      <section className="bg-hero">
        <div className="container-site grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className="eyebrow">AI-assisted job search</p>
            <h1 className="mt-4 text-5xl font-bold leading-[1.05] md:text-6xl">Find the jobs that fit you — faster.</h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">
              CareerPilot matches you with relevant roles and explains why, helps you tailor your resume truthfully, and keeps every application organized.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild><Link to="/signup">Find my matches <ArrowRight /></Link></Button>
              <Button size="lg" variant="outline" asChild><Link to="/features/$slug" params={{ slug: "job-matching" }}>Explore demo</Link></Button>
            </div>
          </div>
          <DashboardPreview />
        </div>
      </section>

      <section className="container-site py-20">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-3 text-3xl font-bold md:text-4xl">One workflow, from profile to offer stage.</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-5">
          {workflow.map((w) => (
            <li key={w.step} className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <span className="font-display text-sm font-bold text-primary">{w.step}</span>
              <p className="mt-2 font-semibold">{w.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{w.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-mint py-20">
        <div className="container-site">
          <h2 className="text-3xl font-bold md:text-4xl">Everything your search needs</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {all.map((f) => (
              <Link key={f.slug} to="/features/$slug" params={{ slug: f.slug }} className="group rounded-2xl border border-border bg-card p-6 shadow-card transition hover:-translate-y-0.5 hover:border-primary/40">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint"><f.icon className="h-5 w-5 text-primary" /></div>
                <h3 className="mt-5 text-lg font-semibold">{f.tagline}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Learn about {f.name} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
            <Link to="/signup" className="group rounded-2xl border border-border bg-card p-6 shadow-card transition hover:-translate-y-0.5 hover:border-primary/40">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint"><trackerFeature.icon className="h-5 w-5 text-primary" /></div>
              <h3 className="mt-5 text-lg font-semibold">{trackerFeature.tagline}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{trackerFeature.summary}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">Start tracking <ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
        </div>
      </section>

      <section className="container-site py-20">
        <div className="rounded-3xl border border-border bg-card p-8 shadow-card md:p-12">
          <h2 className="text-3xl font-bold">Start with a search</h2>
          <p className="mt-2 text-muted-foreground">Tell us what you're looking for — we'll carry it into your job browser.</p>
          <form
            className="mt-8 grid gap-3 md:grid-cols-[1.4fr_1fr_0.8fr_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              const search = { q: q || undefined, location: location || undefined, mode: mode === "any" ? undefined : mode };
              if (user) navigate({ to: "/app/jobs", search });
              else navigate({ to: "/signup", search });
            }}
          >
            <label className="relative">
              <span className="sr-only">Job title, keyword or company</span>
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, keyword or company" className="h-12 pl-9" />
            </label>
            <label className="relative">
              <span className="sr-only">Location</span>
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or country" className="h-12 pl-9" />
            </label>
            <label>
              <span className="sr-only">Work mode</span>
              <select value={mode} onChange={(e) => setMode(e.target.value)} className="h-12 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="any">Any work mode</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </select>
            </label>
            <Button type="submit" size="lg" className="h-12">Search jobs</Button>
          </form>
        </div>
      </section>

      <section className="bg-app py-20">
        <div className="container-site">
          <h2 className="text-center text-3xl font-bold">What a better search can feel like</h2>
          <div className="mt-10"><Testimonials /></div>
        </div>
      </section>

      <section className="container-site py-20">
        <h2 className="text-center text-3xl font-bold">Simple pricing</h2>
        <p className="mt-2 text-center text-muted-foreground">Start free. Upgrade when your search picks up.</p>
        <div className="mt-10"><PricingCards /></div>
      </section>

      <section className="container-site max-w-3xl pb-4">
        <h2 className="mb-8 text-center text-3xl font-bold">Questions, answered</h2>
        <FaqList />
      </section>

      <FinalCta />
    </SiteLayout>
  );
}
