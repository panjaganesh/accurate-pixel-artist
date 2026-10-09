import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageIntro } from "@/components/site/SiteLayout";
import { FaqList, PricingCards } from "@/components/site/Blocks";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — CareerPilot" },
      { name: "description", content: "Start free with job matching and tracking. Upgrade to Pro for unlimited tailoring." },
      { property: "og:title", content: "Pricing — CareerPilot" },
      { property: "og:description", content: "Start free with job matching and tracking. Upgrade to Pro for unlimited tailoring." },
    ],
  }),
  component: () => (
    <SiteLayout>
      <PageIntro eyebrow="Pricing" title="Plans that grow with your search">No hidden fees. Cancel anytime.</PageIntro>
      <section className="container-site py-16"><PricingCards /></section>
      <section className="container-site max-w-3xl pb-20"><FaqList /></section>
    </SiteLayout>
  ),
});
