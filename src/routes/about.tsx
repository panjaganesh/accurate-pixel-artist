import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageIntro } from "@/components/site/SiteLayout";
import { FinalCta } from "@/components/site/Blocks";

const values = [
  { t: "Honest by default", b: "We label estimates as estimates and never invent experience on your behalf." },
  { t: "You stay in control", b: "Nothing gets sent or submitted without your explicit confirmation." },
  { t: "Private by design", b: "Your resume and profile are yours. We don't sell or share them." },
];

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — CareerPilot" },
      { name: "description", content: "Why we're building a more honest, organized job search experience." },
      { property: "og:title", content: "About — CareerPilot" },
      { property: "og:description", content: "Why we're building a more honest, organized job search experience." },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageIntro eyebrow="About" title="Job searching should feel less like guesswork">
        CareerPilot brings matching, preparation and tracking together so you can spend your energy on the roles that fit.
      </PageIntro>
      <section className="container-site grid gap-6 py-16 md:grid-cols-3">
        {values.map((v) => (
          <div key={v.t} className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-semibold">{v.t}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{v.b}</p>
          </div>
        ))}
      </section>
      <FinalCta />
    </SiteLayout>
  ),
});
