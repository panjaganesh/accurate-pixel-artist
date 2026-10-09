import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { GoogleIcon } from "./AuthCard";

export function GoogleButton({ redirect, onSignedIn }: { redirect: string; onSignedIn: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        sessionStorage.setItem("cp-post-auth", redirect);
        const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
        if (result.error) {
          toast.error("Google sign-in didn't complete. Please try again.");
          setBusy(false);
          return;
        }
        if (result.redirected) return;
        onSignedIn();
      }}
    >
      <GoogleIcon /> Continue with Google
    </Button>
  );
}
