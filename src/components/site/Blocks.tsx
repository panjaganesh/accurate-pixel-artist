import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { faqs, plans, testimonials } from "@/lib/content";

export function PricingCards() {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {plans.map((p) => (
        <div key={p.name} className={`flex flex-col rounded-2xl border bg-card p-7 shadow-card ${p.highlighted ? "border-primary ring-1 ring-primary" : "border-border"}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{p.name}</h3>
            {p.highlighted && <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-accent-foreground">Most popular</span>}
          </div>
          <p className="mt-4 font-display text-4xl font-bold">{p.price}<span className="ml-1 text-sm font-normal text-muted-foreground">{p.period}</span></p>
          <p className="mt-2 text-sm text-muted-foreground">{p.blurb}</p>
          <ul className="mt-6 flex-1 space-y-3 text-sm">
            {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-primary" />{f}</li>)}
          </ul>
          <Button className="mt-8" variant={p.highlighted ? "default" : "outline"} asChild>
            {p.name === "Teams" ? <Link to="/contact">{p.cta}</Link> : <Link to="/signup">{p.cta}</Link>}
          </Button>
        </div>
      ))}
    </div>
  );
}

export function FaqList({ items = faqs }: { items?: typeof faqs }) {
  return (
    <Accordion type="single" collapsible className="rounded-2xl border border-border bg-card px-6">
      {items.map((f) => (
        <AccordionItem key={f.q} value={f.q}>
          <AccordionTrigger className="py-5 text-left text-base font-semibold">{f.q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-muted-foreground">{f.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export function Testimonials() {
  return (
    <div>
      <div className="grid gap-6 md:grid-cols-3">
        {testimonials.map((t) => (
          <figure key={t.name} className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <blockquote className="text-foreground">“{t.quote}”</blockquote>
            <figcaption className="mt-4 text-sm text-muted-foreground">— {t.name}</figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">Illustrative examples — not real customer testimonials.</p>
    </div>
  );
}

export function FinalCta() {
  return (
    <section className="container-site py-20">
      <div className="rounded-3xl bg-mint px-8 py-14 text-center">
        <h2 className="text-3xl font-bold md:text-4xl">Your next role, with a clearer path.</h2>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Create a free profile in a few minutes and see explained matches right away.</p>
        <Button size="lg" className="mt-8" asChild><Link to="/signup">Create free account</Link></Button>
      </div>
    </section>
  );
}
