import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { Profile } from "./auth";
import { keywordsIn } from "./skill-keywords";

export type Job = Tables<"jobs">;

export const jobSearchSchema = z.object({
  q: z.string().optional(),
  location: z.string().optional(),
  mode: z.string().optional(), // comma list
  type: z.string().optional(),
  level: z.string().optional(),
  industry: z.string().optional(),
  company: z.string().optional(),
  skills: z.string().optional(),
  salaryMin: z.coerce.number().optional(),
  currency: z.string().optional(),
  posted: z.coerce.number().optional(), // days
  sponsorship: z.enum(["yes"]).optional(),
  matchMin: z.coerce.number().optional(),
  sort: z.enum(["relevance", "date", "salary", "match"]).optional(),
  page: z.coerce.number().optional(),
  job: z.string().optional(),
});
export type JobSearch = z.infer<typeof jobSearchSchema>;

export const list = (v?: string) => (v ? v.split(",").filter(Boolean) : []);

export const jobsQuery = queryOptions({
  queryKey: ["jobs"],
  queryFn: async () => {
    const { data, error } = await supabase.from("jobs").select("*").eq("is_active", true).order("posted_at", { ascending: false }).limit(1000);
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
  refetchInterval: 2 * 60_000,
  refetchOnWindowFocus: true,
});

export const baseResumeQuery = (uid: string) => queryOptions({
  queryKey: ["base_resume", uid],
  queryFn: async () => {
    const { data, error } = await supabase.from("base_resumes").select("content,updated_at").eq("user_id", uid).maybeSingle();
    if (error) throw error;
    return data;
  },
});

/** Keywords found in the user's resume text (same dictionary used to tag job descriptions). */
export const resumeKeywords = (text: string | null | undefined) => (text ? keywordsIn(text) : []);

export const savedJobsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["saved-jobs", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("saved_jobs").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const applicationsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["applications", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("applications").select("*").order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const isExpired = (j: Job) => !!j.expires_at && new Date(j.expires_at).getTime() < Date.now();

export function formatSalary(j: Pick<Job, "salary_min" | "salary_max" | "salary_currency" | "salary_period">) {
  if (j.salary_min == null && j.salary_max == null) return null;
  const cur = j.salary_currency ?? "";
  const fmt = (n: number) => (j.salary_period === "hour" ? n.toString() : n >= 1000 ? `${Math.round(n / 1000)}k` : n.toString());
  const range = j.salary_min != null && j.salary_max != null ? `${fmt(j.salary_min)}–${fmt(j.salary_max)}` : fmt((j.salary_min ?? j.salary_max)!);
  const per = j.salary_period === "hour" ? "/hr" : j.salary_period === "month" ? "/mo" : "/yr";
  return `${cur} ${range}${per}`;
}

export function postedAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)} mo ago`;
}

export const initials = (s: string) => s.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

/* ------------------------------------------------------------------ */
/* Rule-based match estimate                                            */
/* Weights: skills 40, role 15, seniority 15, industry 10,              */
/* location/work mode 10, salary 10. Dimensions with missing data on    */
/* either side are reported as "unknown" and excluded from the score.   */
/* Hard eligibility (sponsorship needed but not offered; expired) is    */
/* reported separately and does not get blended into the score.         */
/* ------------------------------------------------------------------ */

export type Match = {
  score: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  unknowns: string[];
  blockers: string[];
  experience: string;
  location: string;
  explanation: string;
  completenessCaveat: boolean;
};

const LEVELS = ["entry", "mid", "senior", "lead", "executive"];
const norm = (s: string) => s.toLowerCase().trim();
const PERIOD_TO_YEAR: Record<string, number> = { year: 1, month: 12, hour: 2080 };

export function matchJob(job: Job, p: Profile | null | undefined, resumeKw: string[] = []): Match {
  const unknowns: string[] = [];
  const blockers: string[] = [];
  let earned = 0;
  let possible = 0;

  if (isExpired(job)) blockers.push("This listing has expired");
  if (p?.needs_sponsorship === true && job.sponsorship === false) blockers.push("Employer states no visa sponsorship");
  if (p?.needs_sponsorship === true && job.sponsorship == null) unknowns.push("Visa sponsorship not stated");

  // Skills
  const userSkills = new Set([...(p?.skills ?? []), ...resumeKw].map(norm));
  const matchedSkills = job.skills.filter((s) => userSkills.has(norm(s)));
  const missingSkills = job.skills.filter((s) => !userSkills.has(norm(s)));
  if (userSkills.size && job.skills.length) {
    possible += 40;
    earned += 40 * (matchedSkills.length / job.skills.length);
  } else unknowns.push(userSkills.size ? "Job lists no skills" : "Upload your resume or add skills to compare");

  // Role
  if (p?.target_roles.length) {
    possible += 15;
    const title = norm(job.title);
    const hit = p.target_roles.some((r) => norm(r).split(/\s+/).filter((w) => w.length > 2).some((w) => title.includes(w)));
    if (hit) earned += 15;
  } else unknowns.push("No target roles set");

  // Seniority
  let experience = "Unknown";
  if (p?.experience_level && job.experience_level) {
    possible += 15;
    const diff = LEVELS.indexOf(job.experience_level) - LEVELS.indexOf(p.experience_level);
    earned += diff === 0 ? 15 : Math.abs(diff) === 1 ? 8 : 0;
    experience = diff === 0 ? "Matches your level" : diff > 0 ? `Role is ${diff} level${diff > 1 ? "s" : ""} above yours` : `Role is ${-diff} level${diff < -1 ? "s" : ""} below yours`;
  } else unknowns.push("Experience level");

  // Industry
  if (p?.industries.length && job.industry) {
    possible += 10;
    if (p.industries.includes(job.industry)) earned += 10;
  }

  // Location & mode
  let location = "Unknown";
  if (p?.work_modes.length && job.work_mode) {
    possible += 10;
    const modeOk = p.work_modes.includes(job.work_mode);
    const locOk = job.work_mode === "remote" || !p.preferred_locations.length ||
      p.preferred_locations.some((l) => job.location && norm(job.location).includes(norm(l).split(",")[0]!));
    earned += modeOk && locOk ? 10 : modeOk || locOk ? 5 : 0;
    location = modeOk && locOk ? "Fits your location and work-mode preferences" : !modeOk ? "Work mode differs from your preferences" : "Location outside your preferred areas";
  } else unknowns.push("Work mode preferences");

  // Salary
  if (job.salary_max != null || job.salary_min != null) {
    if (p?.salary_min != null && p.salary_currency === job.salary_currency) {
      possible += 10;
      const jobTop = (job.salary_max ?? job.salary_min!) * (PERIOD_TO_YEAR[job.salary_period ?? "year"] ?? 1);
      const want = p.salary_min * (PERIOD_TO_YEAR[p.salary_period] ?? 1);
      earned += jobTop >= want ? 10 : jobTop >= want * 0.9 ? 5 : 0;
    } else unknowns.push(p?.salary_min == null ? "Your salary expectations" : "Salary in a different currency");
  } else unknowns.push("Salary not listed");

  const score = possible >= 30 ? Math.round((earned / possible) * 100) : null;
  const parts: string[] = [];
  if (matchedSkills.length) parts.push(`${matchedSkills.length} of ${job.skills.length} job keywords match your resume/skills`);
  if (experience !== "Unknown") parts.push(experience.toLowerCase());
  if (location !== "Unknown") parts.push(location.toLowerCase());
  return {
    score,
    matchedSkills,
    missingSkills,
    unknowns,
    blockers,
    experience,
    location,
    explanation: parts.length ? parts.join("; ") + "." : "Not enough profile information to compare yet.",
    completenessCaveat: possible < 70,
  };
}

export const APP_STATUSES = ["saved", "preparing", "applied", "screening", "interview", "offer", "rejected", "withdrawn"] as const;
export type AppStatus = (typeof APP_STATUSES)[number];
export const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
