// Server-only sync engine: per-source lock, normalize, dedupe, insert/update, safe expiry, run logging.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { ADAPTERS, isUSJob, type JobRow, type JobSource } from "./job-feeds.server";

type Admin = SupabaseClient<Database>;
export type Trigger = "schedule" | "manual" | "retry" | "test";
export type SourceResult = { source: string; status: "success" | "failed" | "skipped"; fetched: number; new: number; updated: number; duplicates: number; expired: number; error?: string };

const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
async function hash(j: JobRow) {
  const s = JSON.stringify([j.title, j.company, j.location, j.description, j.employment_type, j.work_mode, j.salary_min, j.salary_max, j.salary_currency, j.source_url, j.posted_at]);
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function fetchSource(s: JobSource) {
  const adapter = ADAPTERS[s.kind];
  if (!adapter) throw new Error(`No adapter for source type "${s.kind}".`);
  const delay = () => new Promise<void>((r) => setTimeout(r, s.request_delay_ms));
  const raw = await adapter(s, delay);
  const valid = raw.filter((j) => j.title && j.company && (!s.us_only || isUSJob(j)));
  return { raw: raw.length, jobs: valid };
}

export async function syncSource(admin: Admin, s: JobSource, trigger: Trigger, expireAfter: number): Promise<SourceResult> {
  const r: SourceResult = { source: s.name, status: "success", fetched: 0, new: 0, updated: 0, duplicates: 0, expired: 0 };
  const { data: claimed } = await admin.rpc("claim_job_source", { _source_id: s.id, _seconds: 240 });
  if (!claimed) {
    await admin.from("job_sync_runs").insert({ source_id: s.id, trigger, status: "skipped", finished_at: new Date().toISOString(), error: "A sync for this source is already running." });
    return { ...r, status: "skipped", error: "Already running" };
  }
  const { data: run } = await admin.from("job_sync_runs").insert({ source_id: s.id, trigger, status: "running" }).select("id").single();
  const now = new Date().toISOString();
  try {
    const { jobs } = await fetchSource(s);
    r.fetched = jobs.length;

    // Dedupe inside the batch (same external id or same canonical URL).
    const seenIds = new Set<string>(), seenUrls = new Set<string>(), batch: JobRow[] = [];
    for (const j of jobs) {
      if (seenIds.has(j.id) || (j.canonical_url && seenUrls.has(j.canonical_url))) { r.duplicates++; continue; }
      seenIds.add(j.id); if (j.canonical_url) seenUrls.add(j.canonical_url); batch.push(j);
    }
    // Existing rows for this source.
    const existing = new Map<string, { content_hash: string | null; is_active: boolean; missed_checks: number }>();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await admin.from("jobs").select("id,content_hash,is_active,missed_checks").eq("source_id", s.id).range(from, from + 999);
      if (error) throw error;
      data.forEach((d) => existing.set(d.id, d));
      if (data.length < 1000) break;
    }
    // Cross-source duplicates by canonical URL.
    const fresh = batch.filter((j) => !existing.has(j.id) && j.canonical_url);
    const dupUrls = new Set<string>();
    for (const c of chunk(fresh.map((j) => j.canonical_url!), 100)) {
      const { data } = await admin.from("jobs").select("canonical_url,source_id").in("canonical_url", c).neq("source_id", s.id);
      data?.forEach((d) => d.canonical_url && dupUrls.add(d.canonical_url));
    }

    const writes: JobRow[] = [], touch: string[] = [];
    for (const j of batch) {
      if (!existing.has(j.id) && j.canonical_url && dupUrls.has(j.canonical_url)) { r.duplicates++; continue; }
      const h = await hash(j); const ex = existing.get(j.id);
      const full: JobRow = { ...j, source_id: s.id, content_hash: h, last_seen_at: now, is_active: true, missed_checks: 0, deactivated_at: null, updated_at: now };
      if (!ex) { r.new++; writes.push(full); }
      else if (ex.content_hash !== h || !ex.is_active) { r.updated++; writes.push(full); }
      else touch.push(j.id);
    }
    for (const c of chunk(writes, 200)) { const { error } = await admin.from("jobs").upsert(c, { onConflict: "id" }); if (error) throw error; }
    for (const c of chunk(touch, 200)) await admin.from("jobs").update({ last_seen_at: now, missed_checks: 0 }).in("id", c);

    // Expiry: only after a successful fetch, and never when a source suddenly returns nothing.
    const activeBefore = [...existing.values()].filter((e) => e.is_active).length;
    const keep = new Set(batch.map((j) => j.id));
    if (batch.length === 0 && activeBefore > 0) {
      r.error = "Source returned 0 listings — expiry skipped as a safety measure.";
    } else {
      const groups = new Map<number, string[]>();
      for (const [id, e] of existing) if (e.is_active && !keep.has(id)) {
        const n = e.missed_checks + 1; groups.set(n, [...(groups.get(n) ?? []), id]);
      }
      for (const [n, ids] of groups) for (const c of chunk(ids, 200)) {
        const expire = n >= expireAfter;
        await admin.from("jobs").update(expire ? { missed_checks: n, is_active: false, deactivated_at: now } : { missed_checks: n }).in("id", c);
        if (expire) r.expired += c.length;
      }
    }
    await admin.from("job_sources").update({ last_run_at: now, last_success_at: new Date().toISOString(), last_status: "success", last_error: r.error ?? null, consecutive_failures: 0, locked_until: null }).eq("id", s.id);
  } catch (e) {
    r.status = "failed"; r.error = (e as Error).message?.slice(0, 500) || "Unknown error";
    console.error(`[job-sync] ${s.name} failed:`, e);
    await admin.from("job_sources").update({ last_run_at: now, last_status: "failed", last_error: r.error, consecutive_failures: s.consecutive_failures + 1, locked_until: null }).eq("id", s.id);
  }
  if (run) await admin.from("job_sync_runs").update({
    status: r.status, finished_at: new Date().toISOString(), fetched: r.fetched, new_count: r.new, updated_count: r.updated,
    duplicate_count: r.duplicates, expired_count: r.expired, error: r.error ?? null,
  }).eq("id", run.id);
  console.log(`[job-sync] ${s.name}: ${r.status} fetched=${r.fetched} new=${r.new} updated=${r.updated} dup=${r.duplicates} expired=${r.expired}`);
  return r;
}

export async function runSync(admin: Admin, trigger: Trigger, opts: { sourceId?: string | undefined; onlyFailed?: boolean | undefined } = {}) {
  const { data: settings } = await admin.from("job_sync_settings").select("*").eq("id", 1).single();
  let q = admin.from("job_sources").select("*").eq("enabled", true);
  if (opts.sourceId) q = q.eq("id", opts.sourceId);
  if (opts.onlyFailed) q = q.eq("last_status", "failed");
  const { data: sources, error } = await q;
  if (error) throw error;
  const results: SourceResult[] = [];
  const queue = [...sources];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) results.push(await syncSource(admin, s, trigger, settings?.missing_checks_to_expire ?? 3));
  }));
  if (!opts.sourceId && !opts.onlyFailed) {
    const mins = settings?.interval_minutes ?? 15;
    await admin.from("job_sync_settings").update({ last_run_at: new Date().toISOString(), next_run_at: new Date(Date.now() + mins * 60_000 - 60_000).toISOString() }).eq("id", 1);
  }
  return results;
}
