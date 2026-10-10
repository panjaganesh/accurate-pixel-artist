import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, ExternalLink, LayoutList, KanbanSquare, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/app/AppShell";
import { APP_STATUSES, applicationsQuery, statusLabel } from "@/lib/jobs";
import { cn } from "@/lib/utils";

type App = Tables<"applications">;

export const Route = createFileRoute("/_authenticated/app/applications")({
  head: () => ({ meta: [{ title: "Applications — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(applicationsQuery(context.user.id)),
  component: ApplicationsPage,
});

function ApplicationsPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data: apps } = useSuspenseQuery(applicationsQuery(user.id));
  const [view, setView] = useState<"board" | "list">("board");
  const [editing, setEditing] = useState<App | "new" | null>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: applicationsQuery(user.id).queryKey });
    qc.invalidateQueries({ queryKey: ["dashboard-stats", user.id] });
  };

  const setStatus = async (a: App, status: string) => {
    const { error } = await supabase.from("applications").update({ status, ...(status === "applied" && !a.applied_on ? { applied_on: new Date().toISOString().slice(0, 10) } : {}) }).eq("id", a.id);
    if (error) { toast.error("Couldn't update status."); return; }
    toast.success(`Moved to ${statusLabel(status)}`);
    refresh();
  };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Applications"
        description={`${apps.length} tracked`}
        actions={
          <div className="flex gap-2">
            <div className="flex rounded-xl border border-border bg-card p-1" role="group" aria-label="View">
              <button onClick={() => setView("board")} aria-pressed={view === "board"} className={cn("flex h-9 items-center gap-1 rounded-lg px-3 text-sm", view === "board" && "bg-mint text-accent-foreground")}><KanbanSquare className="h-4 w-4" /> Board</button>
              <button onClick={() => setView("list")} aria-pressed={view === "list"} className={cn("flex h-9 items-center gap-1 rounded-lg px-3 text-sm", view === "list" && "bg-mint text-accent-foreground")}><LayoutList className="h-4 w-4" /> List</button>
            </div>
            <Button onClick={() => setEditing("new")}><Plus /> Add application</Button>
          </div>
        }
      />

      {apps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <p className="font-semibold">Nothing tracked yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Track a job from search, or add an application you made elsewhere.</p>
          <div className="mt-4 flex justify-center gap-2"><Button asChild variant="outline"><Link to="/app/jobs">Find jobs</Link></Button><Button onClick={() => setEditing("new")}>Add manually</Button></div>
        </div>
      ) : view === "board" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {APP_STATUSES.map((s) => {
            const col = apps.filter((a) => a.status === s);
            return (
              <section key={s} aria-label={statusLabel(s)} className="w-64 shrink-0 rounded-2xl bg-muted/60 p-3"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { const id = e.dataTransfer.getData("text/plain"); const a = apps.find((x) => x.id === id); if (a && a.status !== s) setStatus(a, s); }}>
                <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-semibold">{statusLabel(s)}<span className="text-muted-foreground">{col.length}</span></h2>
                <div className="space-y-2">
                  {col.map((a) => (
                    <article key={a.id} draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", a.id)} className="rounded-xl border border-border bg-card p-3 shadow-card">
                      <button onClick={() => setEditing(a)} className="w-full text-left"><p className="text-sm font-semibold">{a.title}</p><p className="text-xs text-muted-foreground">{a.company}</p></button>
                      {a.interview_at && <p className="mt-2 flex items-center gap-1 text-xs text-accent-foreground"><CalendarClock className="h-3 w-3" />{new Date(a.interview_at).toLocaleDateString()}</p>}
                      <select aria-label={`Status for ${a.title}`} value={a.status} onChange={(e) => setStatus(a, e.target.value)} className="mt-2 h-9 w-full rounded-md border border-input bg-background px-2 text-xs">
                        {APP_STATUSES.map((o) => <option key={o} value={o}>{statusLabel(o)}</option>)}
                      </select>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-muted-foreground"><tr><th className="p-4 font-medium">Role</th><th className="p-4 font-medium">Status</th><th className="p-4 font-medium">Applied</th><th className="p-4 font-medium">Interview</th><th className="p-4 font-medium">Follow-up</th></tr></thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0">
                  <td className="p-4"><button onClick={() => setEditing(a)} className="text-left"><span className="font-semibold">{a.title}</span><br /><span className="text-muted-foreground">{a.company}</span></button></td>
                  <td className="p-4"><select aria-label={`Status for ${a.title}`} value={a.status} onChange={(e) => setStatus(a, e.target.value)} className="h-9 rounded-md border border-input bg-background px-2">{APP_STATUSES.map((o) => <option key={o} value={o}>{statusLabel(o)}</option>)}</select></td>
                  <td className="p-4 text-muted-foreground">{a.applied_on ?? "—"}</td>
                  <td className="p-4 text-muted-foreground">{a.interview_at ? `${new Date(a.interview_at).toLocaleString()} ${a.interview_tz ?? ""}` : "—"}</td>
                  <td className="p-4 text-muted-foreground">{a.follow_up_on ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <EditDialog app={editing === "new" ? null : editing} userId={user.id} onClose={() => setEditing(null)} onSaved={refresh} />}
    </div>
  );
}

const toLocalInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

function EditDialog({ app, userId, onClose, onSaved }: { app: App | null; userId: string; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    title: app?.title ?? "", company: app?.company ?? "", status: app?.status ?? "preparing", source_url: app?.source_url ?? "",
    applied_on: app?.applied_on ?? "", interview_at: toLocalInput(app?.interview_at ?? null),
    interview_tz: app?.interview_tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone, follow_up_on: app?.follow_up_on ?? "",
    resume_label: app?.resume_label ?? "", notes: app?.notes ?? "",
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const { data: history } = useQuery({
    queryKey: ["app-events", app?.id],
    enabled: !!app,
    queryFn: async () => (await supabase.from("application_events").select("*").eq("application_id", app!.id).order("created_at", { ascending: false })).data ?? [],
  });

  const save = async () => {
    if (!f.title.trim() || !f.company.trim()) { setErr("Role and company are required."); return; }
    if (f.source_url && !/^https?:\/\//.test(f.source_url)) { setErr("Source link must start with http:// or https://"); return; }
    setBusy(true);
    const payload = {
      title: f.title.trim().slice(0, 200), company: f.company.trim().slice(0, 200), status: f.status,
      source_url: f.source_url || null, applied_on: f.applied_on || null,
      interview_at: f.interview_at ? new Date(f.interview_at).toISOString() : null, interview_tz: f.interview_at ? f.interview_tz : null,
      follow_up_on: f.follow_up_on || null, resume_label: f.resume_label || null, notes: f.notes.slice(0, 5000) || null,
    };
    const { error } = app ? await supabase.from("applications").update(payload).eq("id", app.id) : await supabase.from("applications").insert({ ...payload, user_id: userId });
    setBusy(false);
    if (error) { setErr(error.code === "23505" ? "You're already tracking this role at this company." : "Couldn't save. Try again."); return; }
    toast.success("Application saved");
    onSaved();
    onClose();
  };

  const remove = async () => {
    if (!app || !confirm("Delete this application from your tracker?")) return;
    const { error } = await supabase.from("applications").delete().eq("id", app.id);
    if (error) { toast.error("Couldn't delete."); return; }
    onSaved();
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{app ? "Edit application" : "Add application"}</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Role" id="title"><Input id="title" value={f.title} onChange={set("title")} className="h-11" /></F>
          <F label="Company" id="company"><Input id="company" value={f.company} onChange={set("company")} className="h-11" /></F>
          <F label="Status" id="status"><select id="status" value={f.status} onChange={set("status")} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">{APP_STATUSES.map((o) => <option key={o} value={o}>{statusLabel(o)}</option>)}</select></F>
          <F label="Applied on" id="applied_on"><Input id="applied_on" type="date" value={f.applied_on} onChange={set("applied_on")} className="h-11" /></F>
          <F label="Interview date & time" id="interview_at"><Input id="interview_at" type="datetime-local" value={f.interview_at} onChange={set("interview_at")} className="h-11" /></F>
          <F label="Time zone" id="interview_tz"><Input id="interview_tz" value={f.interview_tz} onChange={set("interview_tz")} className="h-11" /></F>
          <F label="Follow-up reminder" id="follow_up_on"><Input id="follow_up_on" type="date" value={f.follow_up_on} onChange={set("follow_up_on")} className="h-11" /></F>
          <F label="Resume version used" id="resume_label"><Input id="resume_label" value={f.resume_label} onChange={set("resume_label")} placeholder="e.g. Design – v2" className="h-11" /></F>
          <div className="sm:col-span-2"><F label="Source link" id="source_url"><Input id="source_url" type="url" value={f.source_url} onChange={set("source_url")} className="h-11" /></F></div>
          <div className="sm:col-span-2"><F label="Notes" id="notes"><Textarea id="notes" value={f.notes} onChange={set("notes")} rows={3} /></F></div>
        </div>
        {app?.source_url && <a href={app.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary"><ExternalLink className="h-4 w-4" /> Open source posting</a>}
        {history && history.length > 0 && (
          <div>
            <p className="text-sm font-semibold">Status history</p>
            <ol className="mt-2 space-y-1 text-xs text-muted-foreground">
              {history.map((h) => <li key={h.id}>{new Date(h.created_at).toLocaleString()} — {h.from_status ? `${statusLabel(h.from_status)} → ` : "Created as "}{statusLabel(h.to_status)}</li>)}
            </ol>
          </div>
        )}
        {err && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{err}</p>}
        <DialogFooter className="gap-2">
          {app && <Button variant="ghost" onClick={remove} className="mr-auto text-destructive"><Trash2 /> Delete</Button>}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={busy}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function F({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label>{children}</div>;
}
