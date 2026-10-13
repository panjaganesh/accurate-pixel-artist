import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { compareRecommended, hasRecommendationProfile, isRelevantRecommendation } from "@/lib/job-recommendations";
import { matchJob, resumeKeywords, type Job } from "@/lib/jobs";
import type { Profile } from "@/lib/auth";

const profile: Profile = { id: "test-user", created_at: "2026-10-01", updated_at: "2026-10-01", full_name: null, headline: null, phone: null, location: null, linkedin_url: null, portfolio_url: null, employment_types: [], onboarding_completed: true, onboarding_step: 8, salary_currency: "USD", salary_period: "year", salary_min: null, salary_max: null, work_authorization: null, years_experience: null, target_roles: ["Software Engineer"], skills: ["Python"], work_modes: ["remote"], preferred_locations: [], industries: [], experience_level: "mid", needs_sponsorship: false };
const job = { title: "Senior Software Engineer", skills: ["Python"], posted_at: "2026-10-12T00:00:00Z", expires_at: null, experience_level: "mid", work_mode: "remote", sponsorship: false } as Job;
const relevant = (j: Job, p: Profile = profile, keywords: string[] = []) => isRelevantRecommendation(j, matchJob(j, p, keywords), p);

describe("Dashboard recommendations", () => {
  it("requires roles, skills, or resume keywords rather than preferences", () => {
    const empty = { ...profile, target_roles: [], skills: [] };
    expect(hasRecommendationProfile(empty, [])).toBe(false);
    expect(hasRecommendationProfile(empty, ["Python"])).toBe(true);
    expect(hasRecommendationProfile(profile, [])).toBe(true);
    expect(relevant({ ...job, title: "Nurse", skills: ["Nursing"] }, empty)).toBe(false);
  });
  it("accepts skill or meaningful role overlap, not generic title fragments", () => {
    expect(relevant(job)).toBe(true);
    expect(relevant({ ...job, title: "Data Analyst" })).toBe(true);
    expect(relevant({ ...job, skills: ["Java"] })).toBe(true);
    expect(relevant({ ...job, title: "Civil Engineer", skills: ["AutoCAD"] })).toBe(false);
    expect(relevant({ ...job, title: "Software Engineering Manager", skills: ["AutoCAD"] })).toBe(false);
  });
  it("recalculates relevance from saved resume keywords and changed requirements", () => {
    const empty = { ...profile, target_roles: [], skills: [] };
    expect(relevant(job, empty)).toBe(false);
    expect(relevant(job, empty, resumeKeywords("I develop applications in Python."))).toBe(true);
    expect(relevant({ ...job, skills: ["Java"] }, empty, ["Python"])).toBe(false);
  });
  it("excludes expired jobs and known eligibility blockers", () => {
    expect(relevant({ ...job, expires_at: "2020-01-01T00:00:00Z" })).toBe(false);
    expect(relevant(job, { ...profile, needs_sponsorship: true })).toBe(false);
    expect(relevant({ ...job, sponsorship: null }, { ...profile, needs_sponsorship: true })).toBe(true);
  });
  it("sorts score descending then posting date descending", () => {
    const rows = [
      { job: { ...job, id: "new-low", posted_at: "2026-10-13" }, match: { ...matchJob(job, profile), score: 40 } },
      { job: { ...job, id: "old-high", posted_at: "2026-10-10" }, match: { ...matchJob(job, profile), score: 90 } },
      { job: { ...job, id: "new-high", posted_at: "2026-10-12" }, match: { ...matchJob(job, profile), score: 90 } },
    ];
    expect(rows.sort(compareRecommended).map((r) => r.job.id)).toEqual(["new-high", "old-high", "new-low"]);
  });
});