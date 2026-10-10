import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, Loader2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ACCEPTED_RESUME_TYPES, extractResumeText } from "@/lib/resume-file";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const baseResumeQuery = (uid: string) => queryOptions({
  queryKey: ["base_resume", uid],
  queryFn: async () => {
    const { data, error } = await supabase.from("base_resumes").select("content,updated_at").eq("user_id", uid).maybeSingle();
    if (error) throw error;
    return data;
  },
});
export const tailoredListQuery = (uid: string) => queryOptions({
  queryKey: ["tailored_resumes", uid],
  queryFn: async () => {
    const { data, error } = await supabase.from("tailored_resumes").select("job_id,created_at,jobs(title,company)").eq("user_id", uid).order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/app/resumes")({
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(baseResumeQuery(context.user.id)),
    context.queryClient.ensureQueryData(tailoredListQuery(context.user.id)),
  ]),
  head: () => ({ meta: [{ title: "Resume Studio — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  component: ResumeStudio,
});

function ResumeStudio() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data: base } = useSuspenseQuery(baseResumeQuery(user.id));
  const { data: tailored } = useSuspenseQuery(tailoredListQuery(user.id));
  const [text, setText] = useState(base?.content ?? "");
  useEffect(() => setText(base?.content ?? ""), [base?.content]);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("base_resumes").upsert({ user_id: user.id, content: text, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Resume saved"); qc.invalidateQueries({ queryKey: ["base_resume", user.id] }); },
    onError: () => toast.error("Couldn't save your resume"),
  });

  const fileInput = useRef<HTMLInputElement>(null);
  const [extracting, setExtracting] = useState(false);
  const onFilePicked = async (file: File | undefined) => {
    if (!file) return;
    setExtracting(true);
    try {
      const extracted = await extractResumeText(file);
      setText(extracted);
      toast.success(`Read ${file.name} — review the text below, then save.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't read that file");
    } finally {
      setExtracting(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Resume Studio</h1>
        <p className="mt-1 text-sm text-muted-foreground">Paste your current resume once. Then open any job and press “Tailor resume” for a version written for that role, using only your real experience.</p>
      </div>
      <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="base" className="font-semibold">Your current resume</label>
          <div>
            <input ref={fileInput} type="file" accept={ACCEPTED_RESUME_TYPES} className="sr-only" aria-label="Upload resume file"
              onChange={(e) => void onFilePicked(e.target.files?.[0])} />
            <Button type="button" variant="outline" size="sm" disabled={extracting} onClick={() => fileInput.current?.click()}>
              {extracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {extracting ? "Reading file…" : "Upload a file"}
            </Button>
          </div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">PDF, Word (.docx), or plain text, up to 5 MB. The text appears below so you can check it before saving.</p>
        <Textarea id="base" className="mt-3 min-h-80 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your full resume text: experience, education, skills, contact details…" maxLength={20000} />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">{text.length.toLocaleString()} / 20,000</span>
          <Button onClick={() => save.mutate()} disabled={save.isPending || text === (base?.content ?? "")}>Save resume</Button>
        </div>
      </section>
      <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <h2 className="font-semibold">Tailored versions</h2>
        {tailored.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">None yet. <Link to="/app/jobs" className="font-semibold text-primary">Find a job</Link> and press “Tailor resume”.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {tailored.map((t) => (
              <li key={t.job_id}>
                <Link to="/app/resumes/$jobId" params={{ jobId: t.job_id }} className="flex min-h-11 items-center gap-3 py-2 hover:text-primary">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="flex-1 text-sm font-medium">{t.jobs?.title} · {t.jobs?.company}</span>
                  <span className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
