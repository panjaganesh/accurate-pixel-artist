import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/app/saved")({
  beforeLoad: () => { throw redirect({ to: "/app/dashboard", search: { view: "saved" }, replace: true }); },
  head: () => ({ meta: [
    { title: "Saved Jobs — CareerPilot" },
    { name: "description", content: "Manage your saved jobs in the CareerPilot Dashboard." },
    { property: "og:title", content: "Saved Jobs — CareerPilot" },
    { property: "og:description", content: "Your career search, organized in CareerPilot." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});
