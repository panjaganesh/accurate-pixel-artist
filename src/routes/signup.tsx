import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AuthShell, Divider, Field, PasswordField } from "@/components/auth/AuthCard";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { friendlyAuthError } from "@/lib/auth";
import { postAuthDestination } from "@/lib/post-auth";

const searchSchema = z.object({
  q: z.string().optional(),
  location: z.string().optional(),
  mode: z.string().optional(),
});

const formSchema = z.object({
  full_name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

export const Route = createFileRoute("/signup")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Create your account — CareerPilot" },
      { name: "description", content: "Create a free CareerPilot account to see explained job matches." },
      { property: "og:title", content: "Create your account — CareerPilot" },
      { property: "og:description", content: "Create a free CareerPilot account to see explained job matches." },
    ],
  }),
  component: Signup,
});

function Signup() {
  const s = Route.useSearch();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const hasSearch = s.q || s.location || s.mode;

  if (hasSearch && typeof window !== "undefined") {
    sessionStorage.setItem("cp-pending-search", JSON.stringify(s));
  }

  if (sentTo) {
    return (
      <AuthShell title="Check your email">
        <div className="flex gap-3 rounded-xl bg-mint p-4 text-sm text-accent-foreground">
          <MailCheck className="h-5 w-5 shrink-0" />
          <p>We sent a confirmation link to <strong>{sentTo}</strong>. Open it to activate your account, then you'll continue to setup.</p>
        </div>
        <Button variant="outline" className="mt-6 w-full" asChild><Link to="/login">Back to sign in</Link></Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtitle={<>Already have one? <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link></>}>
      {hasSearch && (
        <p className="mb-4 rounded-xl bg-mint p-3 text-sm text-accent-foreground">
          We'll keep your search: {[s.q, s.location, s.mode].filter(Boolean).join(" · ")}
        </p>
      )}
      <GoogleButton redirect="/app/dashboard" onSignedIn={async () => navigate({ to: await postAuthDestination("/app/dashboard"), replace: true })} />
      <Divider />
      <form
        noValidate
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = formSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
          if (!r.success) {
            setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
            return;
          }
          setErrors({});
          setBusy(true);
          const { data, error } = await supabase.auth.signUp({
            email: r.data.email,
            password: r.data.password,
            options: { emailRedirectTo: `${window.location.origin}/onboarding`, data: { full_name: r.data.full_name } },
          });
          setBusy(false);
          if (error) return setErrors({ form: friendlyAuthError(error.message) });
          if (data.session) navigate({ to: "/onboarding", replace: true });
          else setSentTo(r.data.email);
        }}
      >
        <Field id="full_name" label="Full name" autoComplete="name" error={errors["full_name"]} />
        <Field id="email" label="Email" type="email" autoComplete="email" error={errors["email"]} />
        <PasswordField autoComplete="new-password" error={errors["password"]} />
        {errors["form"] && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{errors["form"]}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
        <p className="text-xs text-muted-foreground">By continuing you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.</p>
      </form>
    </AuthShell>
  );
}
