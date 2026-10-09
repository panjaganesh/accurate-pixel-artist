import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AuthShell, Divider, Field, PasswordField } from "@/components/auth/AuthCard";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { friendlyAuthError, safeRedirect } from "@/lib/auth";
import { postAuthDestination } from "@/lib/post-auth";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ redirect: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Sign in — CareerPilot" },
      { name: "description", content: "Sign in to your CareerPilot account." },
      { property: "og:title", content: "Sign in — CareerPilot" },
      { property: "og:description", content: "Sign in to your CareerPilot account." },
    ],
  }),
  component: Login,
});

function Login() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const target = safeRedirect(redirect);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const finish = async () => navigate({ to: await postAuthDestination(target), replace: true });

  return (
    <AuthShell title="Welcome back" subtitle={<>New here? <Link to="/signup" className="font-semibold text-primary hover:underline">Create an account</Link></>}>
      <GoogleButton redirect={target} onSignedIn={finish} />
      <Divider />
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const email = String(fd.get("email") ?? "").trim();
          const password = String(fd.get("password") ?? "");
          if (!email || !password) return setError("Enter your email and password.");
          setBusy(true);
          setError(null);
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          setBusy(false);
          if (error) return setError(friendlyAuthError(error.message));
          await finish();
        }}
      >
        <Field id="email" label="Email" type="email" autoComplete="email" required />
        <PasswordField autoComplete="current-password" required />
        <div className="text-right text-sm">
          <Link to="/forgot-password" className="text-primary hover:underline">Forgot password?</Link>
        </div>
        {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </AuthShell>
  );
}
