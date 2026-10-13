import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/app/applications")({
  beforeLoad: () => { throw redirect({ to: "/app/dashboard", search: { view: "applications" }, replace: true }); },
  head: () => ({ meta: [
    { title: "Applications — CareerPilot" },
    { name: "description", content: "Manage your applications in the CareerPilot Dashboard." },
    { property: "og:title", content: "Applications — CareerPilot" },
    { property: "og:description", content: "Your career search, organized in CareerPilot." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});
