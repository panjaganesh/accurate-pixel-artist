import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AuthShell, Field } from "@/components/auth/AuthCard";
import { friendlyAuthError } from "@/lib/auth";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — CareerPilot" },
      { name: "description", content: "Get a link to reset your CareerPilot password." },
      { property: "og:title", content: "Reset your password — CareerPilot" },
      { property: "og:description", content: "Get a link to reset your CareerPilot password." },
    ],
  }),
  component: Forgot,
});

function Forgot() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we'll send you a reset link.">
      {sent ? (
        <p className="rounded-xl bg-mint p-4 text-sm text-accent-foreground">If an account exists for that email, a reset link is on its way.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
            if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
            setBusy(true);
            const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
            setBusy(false);
            if (error) return setError(friendlyAuthError(error.message));
            setSent(true);
          }}
        >
          <Field id="email" label="Email" type="email" autoComplete="email" error={error ?? undefined} />
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</Button>
        </form>
      )}
      <Button variant="ghost" className="mt-4 w-full" asChild><Link to="/login">Back to sign in</Link></Button>
    </AuthShell>
  );
}
