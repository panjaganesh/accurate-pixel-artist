import type { Profile } from "./auth";
import { isExpired, type Job, type Match } from "./jobs";

const roleWords = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}+#]+/gu)?.filter((word) => !["senior", "junior", "sr", "jr", "lead", "principal", "staff", "entry", "level", "and", "or", "the", "of"].includes(word)) ?? [];

export function hasRecommendationProfile(profile: Profile | null | undefined, resumeKeywords: string[]) {
  return !!profile?.target_roles.some((role) => roleWords(role).length > 0) || !!profile?.skills.some((skill) => skill.trim()) || resumeKeywords.some((skill) => skill.trim());
}

export function isRelevantRecommendation(job: Job, match: Match, profile: Profile | null | undefined) {
  if (isExpired(job) || match.blockers.length || match.score == null) return false;
  const title = new Set(roleWords(job.title));
  const roleOverlap = profile?.target_roles.some((role) => {
    const words = roleWords(role);
    return words.length > 0 && words.every((word) => title.has(word));
  });
  return match.matchedSkills.length > 0 || !!roleOverlap;
}

export function compareRecommended(a: { job: Job; match: Match }, b: { job: Job; match: Match }) {
  return (b.match.score ?? -1) - (a.match.score ?? -1) || +new Date(b.job.posted_at) - +new Date(a.job.posted_at);
}