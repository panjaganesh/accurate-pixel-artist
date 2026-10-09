import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AuthShell, PasswordField } from "@/components/auth/AuthCard";
import { friendlyAuthError } from "@/lib/auth";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — CareerPilot" },
      { name: "description", content: "Set a new password for your CareerPilot account." },
      { property: "og:title", content: "Choose a new password — CareerPilot" },
      { property: "og:description", content: "Set a new password for your CareerPilot account." },
    ],
  }),
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <AuthShell title="Choose a new password">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const password = String(fd.get("password") ?? "");
          const confirm = String(fd.get("confirm") ?? "");
          if (password.length < 8) return setError("Use at least 8 characters.");
          if (password !== confirm) return setError("Passwords don't match.");
          setBusy(true);
          const { error } = await supabase.auth.updateUser({ password });
          setBusy(false);
          if (error) return setError(friendlyAuthError(error.message) + " Your reset link may have expired — request a new one.");
          toast.success("Password updated");
          navigate({ to: "/app/dashboard", replace: true });
        }}
      >
        <PasswordField label="New password" autoComplete="new-password" />
        <PasswordField id="confirm" label="Confirm password" autoComplete="new-password" />
        {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving…" : "Update password"}</Button>
      </form>
    </AuthShell>
  );
}
