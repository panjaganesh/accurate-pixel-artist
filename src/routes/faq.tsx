import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageIntro } from "@/components/site/SiteLayout";
import { FaqList, FinalCta } from "@/components/site/Blocks";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — CareerPilot" },
      { name: "description", content: "Answers about match scores, resume tailoring, privacy and pricing." },
      { property: "og:title", content: "FAQ — CareerPilot" },
      { property: "og:description", content: "Answers about match scores, resume tailoring, privacy and pricing." },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageIntro eyebrow="FAQ" title="Frequently asked questions" />
      <section className="container-site max-w-3xl py-16"><FaqList /></section>
      <FinalCta />
    </SiteLayout>
  ),
});
