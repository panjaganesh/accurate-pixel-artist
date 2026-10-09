import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageIntro } from "@/components/site/SiteLayout";
import { FinalCta, Testimonials } from "@/components/site/Blocks";

export const Route = createFileRoute("/stories")({
  head: () => ({
    meta: [
      { title: "Stories — CareerPilot" },
      { name: "description", content: "How a calmer, more focused job search can look with CareerPilot." },
      { property: "og:title", content: "Stories — CareerPilot" },
      { property: "og:description", content: "How a calmer, more focused job search can look with CareerPilot." },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageIntro eyebrow="Stories" title="What a focused search looks like">
        We'll share real, approved member stories here. Until then, these examples illustrate typical workflows.
      </PageIntro>
      <section className="container-site py-16"><Testimonials /></section>
      <FinalCta />
    </SiteLayout>
  ),
});
