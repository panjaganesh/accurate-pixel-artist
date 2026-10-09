import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/site/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — CareerPilot" },
      { name: "description", content: "How CareerPilot collects, uses and protects your personal data and resume files." },
      { property: "og:title", content: "Privacy Policy — CareerPilot" },
      { property: "og:description", content: "How CareerPilot collects, uses and protects your personal data and resume files." },
    ],
  }),
  component: () => (
    <LegalPage
      title="Privacy Policy"
      sections={[
        { h: "What we collect", p: "Account details, the profile and preferences you enter, resume files you upload, and activity such as saved jobs and application statuses." },
        { h: "How we use it", p: "To show relevant jobs, estimate fit, power resume and assistant features you request, and operate your account. We don't sell your data." },
        { h: "Resume files", p: "Resumes are stored privately and are accessible only to your account. You can delete them at any time." },
        { h: "AI processing", p: "When you use AI features, the context you select is sent to our AI provider solely to generate your response." },
        { h: "Your choices", p: "You can export or delete your data and close your account from Settings, or by contacting hello@careerpilot.app." },
      ]}
    />
  ),
});
