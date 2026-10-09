import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { FinalCta } from "@/components/site/Blocks";
import { posts } from "@/lib/content";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = posts.find((p) => p.slug === params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Article not found — CareerPilot" }, { name: "robots", content: "noindex" }] };
    const { post } = loaderData;
    return {
      meta: [
        { title: `${post.title} — CareerPilot` },
        { name: "description", content: post.excerpt },
        { property: "og:title", content: post.title },
        { property: "og:description", content: post.excerpt },
        { property: "og:type", content: "article" },
      ],
    };
  },
  component: Article,
});

function Article() {
  const { post } = Route.useLoaderData();
  return (
    <SiteLayout>
      <article className="container-site max-w-2xl py-16">
        <Link to="/blog" className="inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All resources</Link>
        <p className="mt-6 text-sm text-muted-foreground">{post.readTime} read</p>
        <h1 className="mt-2 text-4xl font-bold">{post.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{post.excerpt}</p>
        <div className="mt-10 space-y-5 leading-relaxed">{post.body.map((b, i) => <p key={i}>{b}</p>)}</div>
      </article>
      <FinalCta />
    </SiteLayout>
  );
}
