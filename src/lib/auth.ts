import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;

export const userQuery = queryOptions({
  queryKey: ["auth-user"],
  queryFn: async () => {
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  },
  staleTime: 60_000,
});

export function useUser() {
  return useQuery(userQuery);
}

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export function safeRedirect(value: unknown, fallback = "/app/dashboard") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

export function friendlyAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match. Check them and try again.";
  if (m.includes("email not confirmed")) return "Please confirm your email first — check your inbox for the link.";
  if (m.includes("already registered")) return "An account with this email already exists. Try signing in.";
  if (m.includes("password")) return message;
  if (m.includes("rate")) return "Too many attempts. Please wait a minute and try again.";
  return message || "Something went wrong. Please try again.";
}

/** Share of key profile fields filled in, 0–100. */
export function profileCompletion(p: Profile | null | undefined) {
  if (!p) return { percent: 0, missing: ["Complete onboarding"] };
  const checks: [boolean, string][] = [
    [!!p.full_name, "Your name"],
    [!!p.location, "Your location"],
    [p.target_roles.length > 0, "Target roles"],
    [p.industries.length > 0, "Preferred industries"],
    [!!p.experience_level, "Experience level"],
    [p.employment_types.length > 0, "Employment types"],
    [p.work_modes.length > 0, "Work mode preferences"],
    [p.salary_min != null, "Salary expectations"],
    [p.skills.length > 0, "Skills"],
    [!!p.headline, "Professional headline"],
  ];
  const done = checks.filter(([ok]) => ok).length;
  return { percent: Math.round((done / checks.length) * 100), missing: checks.filter(([ok]) => !ok).map(([, l]) => l) };
}
