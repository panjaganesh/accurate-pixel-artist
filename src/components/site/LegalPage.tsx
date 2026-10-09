import { SiteLayout, PageIntro } from "./SiteLayout";

export function LegalPage({ title, sections }: { title: string; sections: { h: string; p: string }[] }) {
  return (
    <SiteLayout>
      <PageIntro eyebrow="Legal" title={title}>Last updated October 2026. Draft — pending legal review.</PageIntro>
      <section className="container-site max-w-3xl space-y-8 py-16">
        {sections.map((s) => (
          <div key={s.h}>
            <h2 className="text-xl font-semibold">{s.h}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{s.p}</p>
          </div>
        ))}
      </section>
    </SiteLayout>
  );
}
