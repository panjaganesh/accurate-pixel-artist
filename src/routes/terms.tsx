import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/site/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — CareerPilot" },
      { name: "description", content: "The terms that govern your use of CareerPilot." },
      { property: "og:title", content: "Terms of Service — CareerPilot" },
      { property: "og:description", content: "The terms that govern your use of CareerPilot." },
    ],
  }),
  component: () => (
    <LegalPage
      title="Terms of Service"
      sections={[
        { h: "Using CareerPilot", p: "You must provide accurate information and use the service lawfully. You're responsible for content you upload." },
        { h: "No guarantees", p: "Match scores and suggestions are estimates. CareerPilot does not guarantee interviews, offers or ATS outcomes." },
        { h: "Third-party listings", p: "Job listings may come from external sources. We aren't responsible for their accuracy or availability." },
        { h: "Subscriptions", p: "Paid plans renew automatically until cancelled. You can cancel anytime from Billing." },
        { h: "Contact", p: "Questions about these terms? Email hello@careerpilot.app." },
      ]}
    />
  ),
});
