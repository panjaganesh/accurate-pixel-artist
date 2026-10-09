import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { SiteLayout, PageIntro } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  message: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(2000),
});

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — CareerPilot" },
      { name: "description", content: "Questions, partnerships or support — get in touch with the CareerPilot team." },
      { property: "og:title", content: "Contact — CareerPilot" },
      { property: "og:description", content: "Questions, partnerships or support — get in touch with the CareerPilot team." },
    ],
  }),
  component: Contact,
});

function Contact() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ready, setReady] = useState<string | null>(null);
  return (
    <SiteLayout>
      <PageIntro eyebrow="Contact" title="We'd love to hear from you">Email us at hello@careerpilot.app or use the form below.</PageIntro>
      <section className="container-site max-w-xl py-16">
        <form
          noValidate
          className="space-y-5 rounded-2xl border border-border bg-card p-8 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(e.currentTarget));
            const r = schema.safeParse(fd);
            if (!r.success) {
              setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
              return;
            }
            setErrors({});
            const body = encodeURIComponent(`${r.data.message}\n\n— ${r.data.name} (${r.data.email})`);
            setReady(`mailto:hello@careerpilot.app?subject=CareerPilot%20enquiry&body=${body}`);
          }}
        >
          {(["name", "email"] as const).map((f) => (
            <div key={f} className="space-y-2">
              <Label htmlFor={f} className="capitalize">{f}</Label>
              <Input id={f} name={f} type={f === "email" ? "email" : "text"} className="h-11" aria-invalid={!!errors[f]} />
              {errors[f] && <p className="text-sm text-destructive">{errors[f]}</p>}
            </div>
          ))}
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" name="message" rows={5} aria-invalid={!!errors["message"]} />
            {errors["message"] && <p className="text-sm text-destructive">{errors["message"]}</p>}
          </div>
          {ready ? (
            <Button asChild className="w-full"><a href={ready}>Open in your email app</a></Button>
          ) : (
            <Button type="submit" className="w-full">Prepare message</Button>
          )}
          <p className="text-xs text-muted-foreground">Messages are sent from your own email app — nothing is stored on our servers yet.</p>
        </form>
      </section>
    </SiteLayout>
  );
}
