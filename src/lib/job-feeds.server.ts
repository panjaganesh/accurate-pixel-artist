// Server-only: source adapters that pull listings from official public job APIs/feeds
// (and, as a last resort, robots.txt-respecting JSON-LD career pages), normalized into `jobs` rows.
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import { SKILL_KEYWORDS, keywordsIn } from "./skill-keywords";

export type JobRow = TablesInsert<"jobs">;
export type JobSource = Tables<"job_sources">;
const UA = "CareerPilotJobSync/1.0 (+job aggregation; respects robots.txt)";

const decode = (h: string) =>
  h.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&#x27;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
const stripHtml = (h: string) =>
  decode(decode(h).replace(/<(br|\/p|\/li|\/h\d)[^>]*>/gi, "\n").replace(/<li[^>]*>/gi, "• ").replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();

const empType = (s: string | undefined | null) => {
  const t = (s ?? "").toLowerCase();
  return t.includes("part") ? "part_time" : t.includes("contract") || t.includes("freelance") || t.includes("temp") ? "contract" : t.includes("intern") ? "internship" : t ? "full_time" : null;
};
const level = (s: string) => {
  const t = s.toLowerCase();
  return /\b(intern|junior|jr\.?|entry|graduate)\b/.test(t) ? "entry" : /\b(director|vp|head of|chief)\b/.test(t) ? "executive"
    : /\b(lead|staff|principal)\b/.test(t) ? "lead" : /\b(senior|sr\.?)\b/.test(t) ? "senior" : null;
};
const modeOf = (loc: string, hint?: string | null) => {
  const t = `${hint ?? ""} ${loc}`.toLowerCase();
  return /remote/.test(t) ? "remote" : /hybrid/.test(t) ? "hybrid" : "onsite";
};
const iso = (v: unknown) => { const d = new Date(v as string); return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString(); };

export function canonicalUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    url.hash = "";
    for (const k of [...url.searchParams.keys()]) if (/^(utm_|ref$|source$|gh_src$|lever-)/i.test(k)) url.searchParams.delete(k);
    return `${url.protocol}//${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, "")}${url.search}`;
  } catch { return null; }
}

type Base = Omit<JobRow, "skills" | "experience_level" | "is_demo" | "canonical_url"> & { external_id: string };
function row(base: Base, extraTags: string[] = []): JobRow {
  const desc = base.description ?? "";
  const skills = [...new Set([...keywordsIn(`${base.title}\n${desc}`), ...extraTags.filter((t) => SKILL_KEYWORDS.includes(t))])];
  return { ...base, description: desc.slice(0, 12000), skills, experience_level: level(base.title), is_demo: false, canonical_url: canonicalUrl(base.source_url) };
}

// Keep only US openings: US locations, or remote roles open to US-based candidates.
const US_STATES = /\b(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b/;
const US_CITIES = /\b(new york|san francisco|los angeles|chicago|boston|seattle|austin|denver|atlanta|miami|dallas|houston|phoenix|philadelphia|san diego|san jose|portland|minneapolis|detroit|nashville|raleigh|charlotte|columbus|pittsburgh|baltimore|salt lake|st\. louis|kansas city|cleveland|cincinnati|tampa|orlando|sacramento|las vegas|washington,?\s*d\.?c)\b/i;
export function isUSJob(j: Pick<JobRow, "location" | "work_mode">): boolean {
  const loc = (j.location ?? "").toLowerCase();
  if (!loc) return false;
  if (/united states|\busa\b|\bu\.?s\.?a?\.?\b/.test(loc)) return true;
  if (US_STATES.test(j.location ?? "") || US_CITIES.test(loc)) return true;
  if (j.work_mode === "remote" && /anywhere|worldwide|global|^remote$/.test(loc)) return true;
  return false;
}

// ---------- HTTP with timeout, retries + exponential backoff ----------
export class FetchError extends Error {}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function fetchWithRetry(url: string, opts: { accept?: string; retries?: number; timeoutMs?: number } = {}): Promise<Response> {
  const { retries = 3, timeoutMs = 15_000, accept = "application/json" } = opts;
  let last = "";
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
      if (res.ok) return res;
      if (res.status === 401 || res.status === 403) throw new FetchError(`Access denied (${res.status}) — the site requires sign-in or blocks automated access, so it was skipped.`);
      if (res.status === 404) throw new FetchError(`Not found (404) — check the company identifier or URL.`);
      last = `HTTP ${res.status}`;
      if (res.status !== 429 && res.status < 500) throw new FetchError(`Request rejected (${res.status}).`);
      const ra = Number(res.headers.get("retry-after"));
      if (attempt < retries) await sleep(Math.min(30_000, (ra > 0 ? ra * 1000 : 0) || 500 * 2 ** attempt));
    } catch (e) {
      if (e instanceof FetchError) throw e;
      last = (e as Error).name === "TimeoutError" ? `Timed out after ${timeoutMs / 1000}s` : `Network error: ${(e as Error).message}`;
      if (attempt < retries) await sleep(500 * 2 ** attempt);
    }
  }
  throw new FetchError(`${last} after ${retries + 1} attempts (${new URL(url).host}).`);
}
const getJson = async (url: string) => (await fetchWithRetry(url)).json() as Promise<any>;

// ---------- Adapters ----------
type Adapter = (s: JobSource, delay: () => Promise<void>) => Promise<JobRow[]>;

const remotive: Adapter = async () => {
  const d = await getJson("https://remotive.com/api/remote-jobs?limit=300");
  return (d.jobs ?? []).map((j: any) => row({
    id: `remotive-${j.id}`, external_id: String(j.id), title: j.title, company: j.company_name, description: stripHtml(j.description ?? ""),
    location: j.candidate_required_location || "Remote", work_mode: "remote", employment_type: empType(j.job_type),
    industry: j.category ?? null, posted_at: iso(j.publication_date), source_name: "Remotive", source_url: j.url,
  }, j.tags ?? []));
};

const arbeitnow: Adapter = async (_s, delay) => {
  const out: JobRow[] = [];
  for (let page = 1; page <= 3; page++) {
    if (page > 1) await delay();
    const d = await getJson(`https://www.arbeitnow.com/api/job-board-api?page=${page}`);
    for (const j of d.data ?? []) out.push(row({
      id: `arbeitnow-${j.slug}`, external_id: String(j.slug), title: j.title, company: j.company_name, description: stripHtml(j.description ?? ""),
      location: j.location || null, work_mode: j.remote ? "remote" : "onsite", employment_type: empType(j.job_types?.[0]),
      industry: null, posted_at: iso((j.created_at ?? Date.now() / 1000) * 1000), source_name: "Arbeitnow", source_url: j.url,
    }, j.tags ?? []));
    if (!d.links?.next) break;
  }
  return out;
};

const theMuse: Adapter = async (_s, delay) => {
  const out: JobRow[] = [];
  for (let page = 0; page < 3; page++) {
    if (page > 0) await delay();
    const d = await getJson(`https://www.themuse.com/api/public/jobs?page=${page}`);
    for (const j of d.results ?? []) {
      const loc: string = j.locations?.map((l: any) => l.name).join("; ") || "";
      out.push(row({
        id: `muse-${j.id}`, external_id: String(j.id), title: j.name, company: j.company?.name ?? "Unknown", description: stripHtml(j.contents ?? ""),
        location: loc || null, work_mode: modeOf(loc), employment_type: "full_time", industry: j.categories?.[0]?.name ?? null,
        posted_at: iso(j.publication_date), source_name: "The Muse", source_url: j.refs?.landing_page ?? null,
      }));
    }
  }
  return out;
};

const greenhouse: Adapter = async (s) => {
  const board = encodeURIComponent(s.identifier ?? "");
  const d = await getJson(`https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`);
  return (d.jobs ?? []).map((j: any) => {
    const loc = j.location?.name ?? "";
    return row({
      id: `greenhouse-${s.identifier}-${j.id}`, external_id: String(j.id), title: j.title, company: s.name,
      description: stripHtml(j.content ?? ""), location: loc || null, work_mode: modeOf(loc), employment_type: null,
      industry: j.departments?.[0]?.name ?? null, posted_at: iso(j.first_published ?? j.updated_at),
      source_name: s.name, source_url: j.absolute_url,
    });
  });
};

const lever: Adapter = async (s) => {
  const co = encodeURIComponent(s.identifier ?? "");
  const d = await getJson(`https://api.lever.co/v0/postings/${co}?mode=json`);
  return (Array.isArray(d) ? d : []).map((j: any) => {
    const loc = j.categories?.allLocations?.join("; ") || j.categories?.location || "";
    const lists = (j.lists ?? []).map((l: any) => `${l.text}\n${stripHtml(l.content ?? "")}`).join("\n\n");
    const sal = j.salaryRange;
    return row({
      id: `lever-${s.identifier}-${j.id}`, external_id: String(j.id), title: j.text, company: s.name,
      description: [j.descriptionPlain, lists, j.additionalPlain].filter(Boolean).join("\n\n"),
      location: loc || null, work_mode: j.workplaceType === "remote" ? "remote" : j.workplaceType === "hybrid" ? "hybrid" : modeOf(loc),
      employment_type: empType(j.categories?.commitment), industry: j.categories?.team ?? null, posted_at: iso(j.createdAt),
      source_name: s.name, source_url: j.hostedUrl,
      salary_min: sal?.min ?? null, salary_max: sal?.max ?? null, salary_currency: sal?.currency ?? null,
      salary_period: sal?.interval ? (/year/i.test(sal.interval) ? "year" : /hour/i.test(sal.interval) ? "hour" : /month/i.test(sal.interval) ? "month" : null) : null,
    });
  });
};

// Robots.txt check for the generic career-page adapter (User-agent: * rules).
async function robotsAllows(pageUrl: string): Promise<boolean> {
  const u = new URL(pageUrl);
  let txt = "";
  try { txt = await (await fetchWithRetry(`${u.origin}/robots.txt`, { accept: "text/plain", retries: 1 })).text(); }
  catch (e) { if (String((e as Error).message).includes("404")) return true; throw e; }
  let applies = false; const disallow: string[] = []; const allow: string[] = [];
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim(); const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line); if (!m) continue;
    const k = m[1]!.toLowerCase(), v = m[2]!.trim();
    if (k === "user-agent") applies = v === "*" || UA.toLowerCase().startsWith(v.toLowerCase());
    else if (applies && k === "disallow" && v) disallow.push(v);
    else if (applies && k === "allow" && v) allow.push(v);
  }
  const path = u.pathname + u.search;
  const longest = (arr: string[]) => Math.max(-1, ...arr.filter((p) => path.startsWith(p.replace(/\*.*$/, ""))).map((p) => p.length));
  return longest(allow) >= longest(disallow);
}

const careersPage: Adapter = async (s) => {
  if (!s.careers_url) throw new FetchError("No career page URL configured.");
  if (!(await robotsAllows(s.careers_url))) throw new FetchError("Blocked by the site's robots.txt — this page can't be collected.");
  const html = await (await fetchWithRetry(s.careers_url, { accept: "text/html" })).text();
  if (/captcha|cf-challenge|are you a robot/i.test(html) && !/JobPosting/.test(html)) throw new FetchError("The page shows an anti-bot challenge; it was skipped (never bypassed).");
  const postings: any[] = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (n: any) => { if (!n) return; if (Array.isArray(n)) n.forEach(walk); else if (typeof n === "object") { if (n["@type"] === "JobPosting") postings.push(n); walk(n["@graph"]); } };
      walk(JSON.parse(m[1]!));
    } catch { /* ignore malformed block */ }
  }
  if (!postings.length) throw new FetchError("No structured job listings (schema.org JobPosting) found on this page. Use a Greenhouse or Lever source if the company has one.");
  return postings.map((p) => {
    const addr = [p.jobLocation].flat()[0]?.address ?? {};
    const loc = [addr.addressLocality, addr.addressRegion, addr.addressCountry?.name ?? addr.addressCountry].filter(Boolean).join(", ");
    const url = p.url ?? s.careers_url;
    const ext = String(p.identifier?.value ?? p.identifier ?? canonicalUrl(url) ?? p.title);
    const v = p.baseSalary?.value ?? {};
    return row({
      id: `page-${s.id.slice(0, 8)}-${ext.replace(/[^a-z0-9]+/gi, "-").slice(-80)}`, external_id: ext, title: decode(p.title ?? ""),
      company: p.hiringOrganization?.name ?? s.name, description: stripHtml(p.description ?? ""), location: loc || null,
      work_mode: p.jobLocationType === "TELECOMMUTE" ? "remote" : modeOf(loc), employment_type: empType([p.employmentType].flat()[0]),
      industry: null, posted_at: iso(p.datePosted), source_name: s.name, source_url: url,
      salary_min: typeof v.minValue === "number" ? v.minValue : null, salary_max: typeof v.maxValue === "number" ? v.maxValue : null,
      salary_currency: p.baseSalary?.currency ?? null, salary_period: v.unitText ? String(v.unitText).toLowerCase() : null,
      expires_at: p.validThrough ? iso(p.validThrough) : null,
    });
  });
};

export const ADAPTERS: Record<string, Adapter> = { remotive, arbeitnow, themuse: theMuse, greenhouse, lever, careers_page: careersPage };
