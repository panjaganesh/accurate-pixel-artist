// Server-only: pulls listings from free public job feeds and normalizes them into `jobs` rows.
import type { TablesInsert } from "@/integrations/supabase/types";

type JobRow = TablesInsert<"jobs">;

import { SKILL_KEYWORDS, keywordsIn } from "./skill-keywords";

const stripHtml = (h: string) =>
  h.replace(/<(br|\/p|\/li|\/h\d)[^>]*>/gi, "\n").replace(/<li[^>]*>/gi, "• ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();

const empType = (s: string | undefined) => {
  const t = (s ?? "").toLowerCase();
  return t.includes("part") ? "part_time" : t.includes("contract") || t.includes("freelance") ? "contract" : t.includes("intern") ? "internship" : t ? "full_time" : null;
};
const level = (s: string) => {
  const t = s.toLowerCase();
  return /\b(intern|junior|jr\.?|entry|graduate)\b/.test(t) ? "entry" : /\b(director|vp|head of|chief)\b/.test(t) ? "executive"
    : /\b(lead|staff|principal)\b/.test(t) ? "lead" : /\b(senior|sr\.?)\b/.test(t) ? "senior" : null;
};

function row(base: Omit<JobRow, "skills" | "experience_level" | "is_demo">, extraTags: string[] = []): JobRow {
  const desc = base.description ?? "";
  const skills = [...new Set([...keywordsIn(`${base.title}\n${desc}`), ...extraTags.filter((t) => SKILL_KEYWORDS.includes(t))])];
  return { ...base, description: desc.slice(0, 12000), skills, experience_level: level(base.title), is_demo: false };
}

// Keep only US openings: US locations, or remote roles open to US-based candidates.
const US_STATES = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b/;
const US_CITIES = /\b(new york|san francisco|los angeles|chicago|boston|seattle|austin|denver|atlanta|miami|dallas|houston|phoenix|philadelphia|san diego|san jose|portland|minneapolis|detroit|nashville|raleigh|charlotte|columbus|pittsburgh|baltimore|salt lake|st\. louis|kansas city|cleveland|cincinnati|tampa|orlando|sacramento|las vegas|washington,?\s*d\.?c)\b/i;
export function isUSJob(j: Pick<JobRow, "location" | "work_mode">): boolean {
  const loc = (j.location ?? "").toLowerCase();
  if (!loc) return false;
  if (/united states|\busa\b|\bu\.?s\.?a?\.?\b/.test(loc)) return true;
  if (US_STATES.test(j.location ?? "") || US_CITIES.test(loc)) return true;
  // Remote roles open to candidates anywhere include the US.
  if (j.work_mode === "remote" && /anywhere|worldwide|global|^remote$/.test(loc)) return true;
  return false;
}

async function getJson(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": "CareerPilot job sync", Accept: "application/json" } });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return res.json() as Promise<any>;
}

async function remotive(): Promise<JobRow[]> {
  const d = await getJson("https://remotive.com/api/remote-jobs?limit=300");
  return (d.jobs ?? []).map((j: any) => row({
    id: `remotive-${j.id}`, title: j.title, company: j.company_name, description: stripHtml(j.description ?? ""),
    location: j.candidate_required_location || "Remote", work_mode: "remote", employment_type: empType(j.job_type),
    industry: j.category ?? null, posted_at: new Date(j.publication_date).toISOString(),
    source_name: "Remotive", source_url: j.url,
  }, j.tags ?? []));
}

async function arbeitnow(): Promise<JobRow[]> {
  const out: JobRow[] = [];
  for (let page = 1; page <= 3; page++) {
    const d = await getJson(`https://www.arbeitnow.com/api/job-board-api?page=${page}`);
    for (const j of d.data ?? []) out.push(row({
      id: `arbeitnow-${j.slug}`, title: j.title, company: j.company_name, description: stripHtml(j.description ?? ""),
      location: j.location || null, work_mode: j.remote ? "remote" : "onsite", employment_type: empType(j.job_types?.[0]),
      industry: null, posted_at: new Date((j.created_at ?? Date.now() / 1000) * 1000).toISOString(),
      source_name: "Arbeitnow", source_url: j.url,
    }, j.tags ?? []));
    if (!d.links?.next) break;
  }
  return out;
}

async function theMuse(): Promise<JobRow[]> {
  const out: JobRow[] = [];
  for (let page = 0; page < 3; page++) {
    const d = await getJson(`https://www.themuse.com/api/public/jobs?page=${page}`);
    for (const j of d.results ?? []) {
      const loc: string = j.locations?.map((l: any) => l.name).join("; ") || "";
      out.push(row({
        id: `muse-${j.id}`, title: j.name, company: j.company?.name ?? "Unknown", description: stripHtml(j.contents ?? ""),
        location: loc || null, work_mode: /remote/i.test(loc) ? "remote" : /hybrid/i.test(loc) ? "hybrid" : "onsite",
        employment_type: "full_time", industry: j.categories?.[0]?.name ?? null, posted_at: new Date(j.publication_date).toISOString(),
        source_name: "The Muse", source_url: j.refs?.landing_page ?? null,
      }));
    }
  }
  return out;
}

export const FEEDS = { Remotive: remotive, Arbeitnow: arbeitnow, "The Muse": theMuse };

/** Fetch every feed; a failing feed is reported but doesn't stop the others. */
export async function collectJobs() {
  const results = await Promise.allSettled(Object.values(FEEDS).map((f) => f()));
  const names = Object.keys(FEEDS);
  const report: Record<string, number | string> = {};
  const jobs: JobRow[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") { jobs.push(...r.value); report[names[i]!] = r.value.length; }
    else { report[names[i]!] = `failed: ${String(r.reason).slice(0, 120)}`; console.error("Job feed failed", names[i], r.reason); }
  });
  const unique = [...new Map(jobs.filter((j) => j.title && j.company && isUSJob(j)).map((j) => [j.id, j])).values()];
  return { jobs: unique, report };
}
