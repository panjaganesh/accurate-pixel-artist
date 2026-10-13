import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Pencil, Play, Plug, Plus, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { runJobSync, testJobSource } from "@/lib/job-sync.functions";
import { Card, PageHeader } from "@/components/app/AppShell";
import { isAdminQuery } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Source = Tables<"job_sources">;
const KINDS = [
  { v: "greenhouse", l: "Greenhouse board", hint: "Board token, e.g. stripe (from boards.greenhouse.io/stripe)" },
  { v: "lever", l: "Lever postings", hint: "Company slug, e.g. palantir (from jobs.lever.co/palantir)" },
  { v: "careers_page", l: "Career page (structured data)", hint: "Only pages with schema.org JobPosting data; robots.txt is respected" },
  { v: "remotive", l: "Remotive feed", hint: "Public remote-jobs API" },
  { v: "arbeitnow", l: "Arbeitnow feed", hint: "Public jobs API" },
  { v: "themuse", l: "The Muse feed", hint: "Public jobs API" },
];

const syncQuery = queryOptions({
  queryKey: ["job-sync-admin"],
  queryFn: async () => {
    const [sources, settings, runs, active, inactive] = await Promise.all([
      supabase.from("job_sources").select("*").order("name"),
      supabase.from("job_sync_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("job_sync_runs").select("*").order("started_at", { ascending: false }).limit(300),
      supabase.from("jobs").select("id", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("jobs").select("id", { count: "exact", head: true }).eq("is_active", false),
    ]);
    for (const r of [sources, settings, runs]) if (r.error) throw r.error;
    return { sources: sources.data ?? [], settings: settings.data, runs: runs.data ?? [], active: active.count ?? 0, inactive: inactive.count ?? 0 };
  },
  refetchInterval: 30_000,
});

export const Route = createFileRoute("/_authenticated/app/job-sync")({
  head: () => ({ meta: [{ title: "Job Sync Management — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  component: JobSyncPage,
});

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString() : "—");

function JobSyncPage() {
  const { data: isAdmin, isLoading } = useQuery(isAdminQuery);
  if (isLoading) return <Loader2 className="mx-auto mt-20 animate-spin" />;
  if (!isAdmin) return <Card><p className="font-semibold">Admins only</p><p className="mt-1 text-sm text-muted-foreground">You don't have access to job sync management.</p><Button asChild className="mt-4" variant="outline"><Link to="/app/dashboard">Back to dashboard</Link></Button></Card>;
  return <Admin />;
}

function Admin() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery(syncQuery);
  const run = useServerFn(runJobSync);
  const test = useServerFn(testJobSource);
  const [editing, setEditing] = useState<Partial<Source> | null>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["job-sync-admin"] }); qc.invalidateQueries({ queryKey: ["jobs"] }); };

  const sync = useMutation({
    mutationFn: (v: { sourceId?: string; onlyFailed?: boolean }) => run({ data: v }),
    onSuccess: (res) => {
      const failed = res.filter((r) => r.status === "failed").length;
      const sum = res.reduce((a, r) => ({ n: a.n + r.new, u: a.u + r.updated, e: a.e + r.expired }), { n: 0, u: 0, e: 0 });
      if (!res.length) toast.info("No matching enabled sources to sync.");
      else (failed ? toast.warning : toast.success)(`${res.length - failed}/${res.length} sources synced · ${sum.n} new, ${sum.u} updated, ${sum.e} expired`);
      refresh();
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const tester = useMutation({
    mutationFn: (id: string) => test({ data: { sourceId: id } }),
    onSuccess: (r) => r.ok ? toast.success(`Connection OK — ${r.raw} listings found, ${r.kept} kept after filters`, { description: r.sample.join("\n") || undefined }) : toast.error("Connection failed", { description: r.error ?? undefined }),
  });
  const updateSettings = useMutation({
    mutationFn: async (v: { interval_minutes?: number; missing_checks_to_expire?: number }) => {
      const { error } = await supabase.from("job_sync_settings").update({ ...v, updated_at: new Date().toISOString() }).eq("id", 1);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Schedule saved"); refresh(); },
    onError: (e) => toast.error((e as Error).message),
  });
  const toggle = useMutation({
    mutationFn: async (s: Source) => { const { error } = await supabase.from("job_sources").update({ enabled: !s.enabled, updated_at: new Date().toISOString() }).eq("id", s.id); if (error) throw error; },
    onSuccess: refresh, onError: (e) => toast.error((e as Error).message),
  });

  if (isLoading) return <Loader2 className="mx-auto mt-20 animate-spin" />;
  if (error || !data) return <Card><p className="text-destructive">Couldn't load sync data: {(error as Error)?.message}</p></Card>;

  const { sources, settings, runs } = data;
  const latestBySource = new Map<string, Tables<"job_sync_runs">>();
  runs.filter((r) => r.status !== "skipped" && r.status !== "running").forEach((r) => r.source_id && !latestBySource.has(r.source_id) && latestBySource.set(r.source_id, r));
  const latest = [...latestBySource.values()];
  const failed = sources.filter((s) => s.enabled && s.last_status === "failed");
  const totals = latest.reduce((a, r) => ({ f: a.f + r.fetched, n: a.n + r.new_count, u: a.u + r.updated_count, d: a.d + r.duplicate_count, e: a.e + r.expired_count }), { f: 0, n: 0, u: 0, d: 0, e: 0 });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title="Job Sync Management" description="Collect listings from official job APIs and feeds on a schedule."
        actions={<div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={sync.isPending || !failed.length} onClick={() => sync.mutate({ onlyFailed: true })}><RotateCcw /> Retry failed ({failed.length})</Button>
          <Button disabled={sync.isPending} onClick={() => sync.mutate({})}>{sync.isPending ? <Loader2 className="animate-spin" /> : <Play />} Run sync now</Button>
        </div>} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Sources" value={`${sources.filter((s) => s.enabled).length} / ${sources.length}`} sub="enabled / configured" />
        <Stat label="Active jobs" value={data.active} sub={`${data.inactive} expired kept in history`} />
        <Stat label="Collected in latest sync" value={totals.f} sub={`${totals.n} new · ${totals.u} updated · ${totals.d} duplicates · ${totals.e} expired`} />
        <Stat label="Next scheduled sync" value={settings ? new Date(settings.next_run_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"} sub={`Last run ${fmt(settings?.last_run_at)}`} />
      </div>

      {failed.length > 0 && (
        <Card className="border-destructive/40">
          <p className="flex items-center gap-2 font-semibold text-destructive"><AlertTriangle className="h-4 w-4" /> Failed sources</p>
          <ul className="mt-3 space-y-2 text-sm">{failed.map((s) => <li key={s.id}><span className="font-medium">{s.name}:</span> <span className="text-muted-foreground">{s.last_error}</span> <span className="text-xs text-muted-foreground">({s.consecutive_failures} in a row)</span></li>)}</ul>
        </Card>
      )}

      {settings && <Card>
        <p className="font-semibold">Schedule</p>
        <p className="mt-1 text-sm text-muted-foreground">The scheduler checks every 15 minutes on the published app and runs a sync when your interval is due. Jobs are marked expired only after they're missing from several successful checks in a row.</p>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div><Label>Sync every</Label>
            <Select value={String(settings.interval_minutes)} onValueChange={(v) => updateSettings.mutate({ interval_minutes: Number(v) })}>
              <SelectTrigger className="mt-1 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>{[15, 30, 60, 120, 360, 720, 1440].map((m) => <SelectItem key={m} value={String(m)}>{m < 60 ? `${m} minutes` : `${m / 60} hour${m > 60 ? "s" : ""}`}</SelectItem>)}</SelectContent>
            </Select></div>
          <div><Label>Expire after missing checks</Label>
            <Select value={String(settings.missing_checks_to_expire)} onValueChange={(v) => updateSettings.mutate({ missing_checks_to_expire: Number(v) })}>
              <SelectTrigger className="mt-1 w-40"><SelectValue /></SelectTrigger>
              <SelectContent>{[2, 3, 4, 5, 8].map((m) => <SelectItem key={m} value={String(m)}>{m} checks</SelectItem>)}</SelectContent>
            </Select></div>
        </div>
      </Card>}

      <Card className="p-0">
        <div className="flex items-center justify-between p-6 pb-3"><p className="font-semibold">Sources</p><Button size="sm" variant="outline" onClick={() => setEditing({ kind: "greenhouse", enabled: true, us_only: true, request_delay_ms: 1000 })}><Plus /> Add source</Button></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-y border-border text-left text-xs text-muted-foreground"><tr>{["Source", "Type", "Status", "Last success", "Latest run", "Enabled", ""].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>{sources.map((s) => { const r = latestBySource.get(s.id); return (
              <tr key={s.id} className="border-b border-border align-top">
                <td className="px-4 py-3"><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">{s.identifier || s.careers_url}</p></td>
                <td className="px-4 py-3 text-muted-foreground">{KINDS.find((k) => k.v === s.kind)?.l}</td>
                <td className="px-4 py-3">{s.last_status ? <Badge variant={s.last_status === "failed" ? "destructive" : "secondary"}>{s.last_status}</Badge> : <span className="text-muted-foreground">Never run</span>}
                  {s.last_error && <p className="mt-1 max-w-56 text-xs text-muted-foreground">{s.last_error}</p>}</td>
                <td className="px-4 py-3 text-muted-foreground">{fmt(s.last_success_at)}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{r ? `${r.fetched} found · ${r.new_count} new · ${r.updated_count} upd · ${r.duplicate_count} dup · ${r.expired_count} exp` : "—"}</td>
                <td className="px-4 py-3"><Switch checked={s.enabled} onCheckedChange={() => toggle.mutate(s)} aria-label={`Enable ${s.name}`} /></td>
                <td className="px-4 py-3"><div className="flex gap-1">
                  <Button size="icon" variant="ghost" title="Test connection" aria-label={`Test ${s.name}`} disabled={tester.isPending} onClick={() => tester.mutate(s.id)}>{tester.isPending && tester.variables === s.id ? <Loader2 className="animate-spin" /> : <Plug />}</Button>
                  <Button size="icon" variant="ghost" title="Sync this source" aria-label={`Sync ${s.name}`} disabled={sync.isPending || !s.enabled} onClick={() => sync.mutate({ sourceId: s.id })}><Play /></Button>
                  <Button size="icon" variant="ghost" title="Edit" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil /></Button>
                </div></td>
              </tr>); })}</tbody>
          </table>
        </div>
      </Card>

      <JobsBrowser sources={sources} />
      {editing && <SourceDialog value={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return <Card className="p-5"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{sub}</p></Card>;
}

function SourceDialog({ value, onClose, onSaved }: { value: Partial<Source>; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState(value);
  const [err, setErr] = useState<string | null>(null);
  const kind = KINDS.find((k) => k.v === v.kind);
  const needsId = v.kind === "greenhouse" || v.kind === "lever";
  const save = useMutation({
    mutationFn: async () => {
      const name = v.name?.trim() ?? "";
      const identifier = v.identifier?.trim().toLowerCase() || (needsId ? "" : v.kind === "careers_page" ? null : v.kind!);
      if (!name) throw new Error("Name is required.");
      if (needsId && !/^[a-z0-9][a-z0-9._-]{0,80}$/.test(identifier ?? "")) throw new Error("Enter a valid board/company identifier (letters, numbers, - . _).");
      const url = v.careers_url?.trim() || null;
      if (url) { try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { throw new Error("Career page URL must start with http:// or https://"); } }
      if (v.kind === "careers_page" && !url) throw new Error("Career page URL is required for this type.");
      const row = { name: name.slice(0, 100), kind: v.kind!, identifier, careers_url: url, enabled: v.enabled ?? true, us_only: v.us_only ?? true, request_delay_ms: Math.min(60000, Math.max(0, Number(v.request_delay_ms) || 0)), updated_at: new Date().toISOString() };
      const { error } = v.id ? await supabase.from("job_sources").update(row).eq("id", v.id) : await supabase.from("job_sources").insert(row);
      if (error) throw new Error(error.code === "23505" ? "This source already exists." : error.message);
    },
    onSuccess: () => { toast.success("Source saved"); onSaved(); },
    onError: (e) => setErr((e as Error).message),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{v.id ? "Edit source" : "Add source"}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div><Label>Type</Label>
            <Select value={v.kind ?? "greenhouse"} onValueChange={(k) => setV({ ...v, kind: k })} disabled={!!v.id}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>{KINDS.map((k) => <SelectItem key={k.v} value={k.v}>{k.l}</SelectItem>)}</SelectContent>
            </Select>
            <p className="mt-1 text-xs text-muted-foreground">{kind?.hint}</p></div>
          <div><Label htmlFor="sn">Company / source name</Label><Input id="sn" className="mt-1" value={v.name ?? ""} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
          {needsId && <div><Label htmlFor="si">Identifier</Label><Input id="si" className="mt-1" value={v.identifier ?? ""} onChange={(e) => setV({ ...v, identifier: e.target.value })} /></div>}
          <div><Label htmlFor="su">Career page URL {v.kind !== "careers_page" && "(optional)"}</Label><Input id="su" className="mt-1" value={v.careers_url ?? ""} onChange={(e) => setV({ ...v, careers_url: e.target.value })} placeholder="https://" /></div>
          <div><Label htmlFor="sd">Delay between requests (ms)</Label><Input id="sd" type="number" className="mt-1" value={v.request_delay_ms ?? 1000} onChange={(e) => setV({ ...v, request_delay_ms: Number(e.target.value) })} /></div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={v.us_only ?? true} onCheckedChange={(c) => setV({ ...v, us_only: c })} /> Keep US openings only</label>
          <label className="flex items-center gap-2 text-sm"><Switch checked={v.enabled ?? true} onCheckedChange={(c) => setV({ ...v, enabled: c })} /> Enabled</label>
          {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={() => { setErr(null); save.mutate(); }} disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />} Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function JobsBrowser({ sources }: { sources: Source[] }) {
  const [f, setF] = useState({ company: "", source: "all", status: "active", days: "all", page: 0 });
  const { data, isFetching } = useQuery({
    queryKey: ["job-sync-jobs", f],
    queryFn: async () => {
      let q = supabase.from("jobs").select("id,title,company,location,source_name,source_id,is_active,missed_checks,last_seen_at,updated_at,source_url", { count: "exact" });
      if (f.company.trim()) q = q.ilike("company", `%${f.company.trim().replace(/[%_,()]/g, "")}%`);
      if (f.source !== "all") q = q.eq("source_id", f.source);
      if (f.status !== "all") q = q.eq("is_active", f.status === "active");
      if (f.days !== "all") q = q.gte("updated_at", new Date(Date.now() - Number(f.days) * 86_400_000).toISOString());
      const { data, count, error } = await q.order("updated_at", { ascending: false }).range(f.page * 25, f.page * 25 + 24);
      if (error) throw error;
      return { rows: data, count: count ?? 0 };
    },
  });
  const set = (p: Partial<typeof f>) => setF({ ...f, page: 0, ...p });
  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-end gap-3 p-6 pb-3">
        <p className="mr-auto font-semibold">Synced jobs {data && <span className="font-normal text-muted-foreground">({data.count})</span>} {isFetching && <Loader2 className="inline h-3 w-3 animate-spin" />}</p>
        <Input className="w-44" placeholder="Company" aria-label="Filter by company" value={f.company} onChange={(e) => set({ company: e.target.value })} />
        <Select value={f.source} onValueChange={(v) => set({ source: v })}><SelectTrigger className="w-40" aria-label="Filter by source"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All sources</SelectItem>{sources.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
        <Select value={f.status} onValueChange={(v) => set({ status: v })}><SelectTrigger className="w-32" aria-label="Filter by status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any status</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="expired">Expired</SelectItem></SelectContent></Select>
        <Select value={f.days} onValueChange={(v) => set({ days: v })}><SelectTrigger className="w-40" aria-label="Filter by last update"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any update time</SelectItem><SelectItem value="1">Updated 24h</SelectItem><SelectItem value="7">Updated 7 days</SelectItem><SelectItem value="30">Updated 30 days</SelectItem></SelectContent></Select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-y border-border text-left text-xs text-muted-foreground"><tr>{["Job", "Location", "Source", "Status", "Last seen", "Updated"].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>{data?.rows.map((j) => (
            <tr key={j.id} className="border-b border-border">
              <td className="px-4 py-2"><Link to="/app/jobs/$id" params={{ id: j.id }} className="font-medium hover:underline">{j.title}</Link><p className="text-xs text-muted-foreground">{j.company}</p></td>
              <td className="px-4 py-2 text-muted-foreground">{j.location ?? "—"}</td>
              <td className="px-4 py-2 text-muted-foreground">{j.source_name}</td>
              <td className="px-4 py-2"><Badge variant={j.is_active ? "secondary" : "outline"}>{j.is_active ? (j.missed_checks ? `active · missed ${j.missed_checks}` : "active") : "expired"}</Badge></td>
              <td className="px-4 py-2 text-xs text-muted-foreground">{fmt(j.last_seen_at)}</td>
              <td className="px-4 py-2 text-xs text-muted-foreground">{fmt(j.updated_at)}</td>
            </tr>))}
            {data && !data.rows.length && <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No jobs match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      {data && data.count > 25 && <div className="flex items-center justify-end gap-2 p-4 text-sm">
        <Button size="sm" variant="outline" disabled={f.page === 0} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</Button>
        <span className="text-muted-foreground">Page {f.page + 1} of {Math.ceil(data.count / 25)}</span>
        <Button size="sm" variant="outline" disabled={(f.page + 1) * 25 >= data.count} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</Button>
      </div>}
    </Card>
  );
}
