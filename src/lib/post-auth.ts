import { supabase } from "@/integrations/supabase/client";
import { safeRedirect } from "./auth";

/** Where to send a user right after signing in: onboarding first, otherwise their intended page. */
export async function postAuthDestination(intended: string) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return "/login";
  const { data } = await supabase.from("profiles").select("onboarding_completed").eq("id", u.user.id).maybeSingle();
  if (!data?.onboarding_completed) return "/onboarding";
  return safeRedirect(intended);
}
