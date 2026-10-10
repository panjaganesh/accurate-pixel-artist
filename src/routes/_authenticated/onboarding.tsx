import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Logo } from "@/components/site/Logo";
import { ChipGroup, EMPLOYMENT, EXPERIENCE, INDUSTRIES, TagInput, WORK_MODES, labelFor } from "@/components/app/FormBits";
import { profileQuery } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { FileUp, Sparkles } from "lucide-react";
import { extractProfileFromResume, type ResumeProfileFields } from "@/lib/resume-profile.functions";
import { ACCEPTED_RESUME_TYPES, extractResumeText } from "@/lib/resume-file";

function ResumeAutofill({ onFields, filled }: { onFields: (f: ResumeProfileFields) => void; filled: string[] | null }) {
  const extract = useServerFn(extractProfileFromResume);
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setErr(null);
    try {
      setBusy("Reading your file…");
      const text = await extractResumeText(file);
      setBusy("Pulling out your details…");
      const res = await extract({ data: { text } });
      if ("error" in res) setErr(res.error);
      else { onFields(res.fields); qc.invalidateQueries({ queryKey: ["base-resume"] }); }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't read that file.");
    } finally { setBusy(null); }
  };
  return (
    <section className="mt-8 rounded-2xl border border-primary/30 bg-primary/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-primary" /> Fill this in from your resume</p>
          <p className="mt-1 text-sm text-muted-foreground">Upload a PDF, Word or text file. We'll fill what we find — you fill in the rest.</p>
        </div>
        <Button asChild variant="outline" disabled={!!busy}>
          <label className="cursor-pointer">
            {busy ? <Loader2 className="animate-spin" /> : <FileUp />} {busy ?? "Upload resume"}
            <input type="file" accept={ACCEPTED_RESUME_TYPES} className="sr-only" disabled={!!busy}
              onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </Button>
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-destructive">{err}</p>}
      {filled && !err && (
        <p className="mt-3 text-sm">
          {filled.length
            ? <>Filled from your resume: <strong>{filled.join(", ")}</strong>. Please check them, then complete the remaining fields in each step.</>
            : "We didn't find anything new to add — please fill in the fields manually."}
        </p>
      )}
    </section>
  );
}

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Set up your profile — CareerPilot" }, { name: "robots", content: "noindex" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery(context.user.id)),
  component: Onboarding,
});

const STEPS = ["About you", "Roles & industries", "Experience", "Locations", "Salary", "Work authorization", "Resume", "Review"];

type Draft = TablesUpdate<"profiles">;

function Onboarding() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQuery(user.id));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState(Math.min(profile?.onboarding_step ?? 1, 8));
  const [d, setD] = useState<Draft>(() => ({ ...(profile ?? {}) }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Draft) => setD((p) => ({ ...p, ...patch }));
  const [filled, setFilled] = useState<string[] | null>(null);

  // Only fill fields that are still empty, so nothing the user typed is overwritten.
  const applyResume = (f: ResumeProfileFields) => {
    const patch: Draft = {};
    const names: string[] = [];
    const empty = (v: unknown) => v == null || v === "" || (Array.isArray(v) && v.length === 0);
    const take = <K extends keyof ResumeProfileFields & keyof Draft>(k: K, label: string) => {
      const v = f[k];
      if (!empty(v) && empty(d[k])) { (patch as Record<string, unknown>)[k] = v; names.push(label); }
    };
    take("full_name", "Name"); take("location", "Location"); take("linkedin_url", "LinkedIn");
    take("portfolio_url", "Portfolio"); take("headline", "Headline"); take("years_experience", "Years of experience");
    take("experience_level", "Experience level"); take("skills", "Skills"); take("target_roles", "Target roles");
    set(patch);
    setFilled(names);
  };

  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const save = async (next: number, complete = false) => {
    setSaving(true);
    setError(null);
    const { id: _id, created_at: _c, updated_at: _u, ...fields } = d;
    const { error } = await supabase
      .from("profiles")
      .update({ ...fields, onboarding_step: next, ...(complete ? { onboarding_completed: true } : {}) })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      setError("We couldn't save your progress. Check your connection and try again.");
      return false;
    }
    await qc.invalidateQueries({ queryKey: ["profile", user.id] });
    return true;
  };

  const next = async () => {
    if (step === 1 && !d.full_name?.trim()) return setError("Please add your name to continue.");
    if (await save(Math.min(step + 1, 8))) setStep((s) => Math.min(s + 1, 8));
  };

  const finish = async () => {
    if (await save(8, true)) {
      toast.success("Profile saved");
      const pending = sessionStorage.getItem("cp-pending-search");
      if (pending) {
        sessionStorage.removeItem("cp-pending-search");
        try {
          const p = JSON.parse(pending) as { q?: string; location?: string; mode?: string };
          return navigate({ to: "/app/jobs", search: { q: p.q, location: p.location, mode: p.mode }, replace: true });
        } catch { /* ignore malformed */ }
      }
      navigate({ to: "/app/dashboard", replace: true });
    }
  };

  const salaryErr = d.salary_min != null && d.salary_max != null && d.salary_max < d.salary_min;

  return (
    <div className="min-h-screen bg-app">
      <header className="border-b border-border bg-background">
        <div className="container-site flex h-16 items-center justify-between">
          <Logo />
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {saving ? <><Loader2 className="h-3 w-3 animate-spin" /> Saving draft…</> : "Progress is saved as you go"}
          </span>
        </div>
      </header>
      <main className="container-site max-w-2xl py-10">
        <p className="text-sm text-muted-foreground">Step {step} of {STEPS.length} · {STEPS[step - 1]}</p>
        <Progress value={(step / STEPS.length) * 100} className="mt-3 h-2" aria-label="Onboarding progress" />

        {step === 1 && <ResumeAutofill onFields={applyResume} filled={filled} />}

        <section className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-card md:p-8">
          {step === 1 && (
            <Step title="Tell us about you">
              <Text id="full_name" label="Full name" value={d.full_name} onChange={(v) => set({ full_name: v })} />
              <Text id="location" label="Where are you based?" placeholder="e.g. Chicago, IL" value={d.location} onChange={(v) => set({ location: v })} />
              <Text id="linkedin_url" label="LinkedIn URL (optional)" type="url" value={d.linkedin_url} onChange={(v) => set({ linkedin_url: v })} />
              <Text id="portfolio_url" label="Portfolio or website (optional)" type="url" value={d.portfolio_url} onChange={(v) => set({ portfolio_url: v })} />
            </Step>
          )}
          {step === 2 && (
            <Step title="What roles are you targeting?">
              <div className="space-y-2"><Label htmlFor="roles">Target roles</Label><TagInput id="roles" value={d.target_roles ?? []} onChange={(v) => set({ target_roles: v })} placeholder="e.g. Product Designer" /></div>
              <div className="space-y-2"><Label>Preferred industries</Label><ChipGroup label="Industries" options={INDUSTRIES} value={d.industries ?? []} onChange={(v) => set({ industries: v })} /></div>
            </Step>
          )}
          {step === 3 && (
            <Step title="Your experience and job type">
              <div className="space-y-2"><Label>Experience level</Label><ChipGroup single label="Experience level" options={EXPERIENCE} value={d.experience_level ? [d.experience_level] : []} onChange={(v) => set({ experience_level: v[0] ?? null })} /></div>
              <div className="space-y-2"><Label>Employment types</Label><ChipGroup label="Employment types" options={EMPLOYMENT} value={d.employment_types ?? []} onChange={(v) => set({ employment_types: v })} /></div>
            </Step>
          )}
          {step === 4 && (
            <Step title="Where do you want to work?">
              <div className="space-y-2"><Label htmlFor="locs">Preferred locations</Label><TagInput id="locs" value={d.preferred_locations ?? []} onChange={(v) => set({ preferred_locations: v })} placeholder="e.g. New York, Remote US" /></div>
              <div className="space-y-2"><Label>Work modes</Label><ChipGroup label="Work modes" options={WORK_MODES} value={d.work_modes ?? []} onChange={(v) => set({ work_modes: v })} /></div>
            </Step>
          )}
          {step === 5 && (
            <Step title="Salary expectations" hint="Used only to compare with jobs that list pay.">
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField id="salary_min" label="Minimum" value={d.salary_min} onChange={(v) => set({ salary_min: v })} />
                <NumberField id="salary_max" label="Maximum (optional)" value={d.salary_max} onChange={(v) => set({ salary_max: v })} />
              </div>
              {salaryErr && <p className="text-sm text-destructive">Maximum should be at least the minimum.</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Select id="currency" label="Currency" value={d.salary_currency ?? "USD"} onChange={(v) => set({ salary_currency: v })} options={["USD", "EUR", "GBP", "CAD", "INR", "AUD"]} />
                <Select id="period" label="Pay period" value={d.salary_period ?? "year"} onChange={(v) => set({ salary_period: v })} options={["year", "month", "hour"]} />
              </div>
            </Step>
          )}
          {step === 6 && (
            <Step title="Work authorization (optional)" hint="Helps us flag sponsorship requirements. You can skip this.">
              <Text id="work_authorization" label="Authorized to work in" placeholder="e.g. United States" value={d.work_authorization} onChange={(v) => set({ work_authorization: v })} />
              <div className="space-y-2">
                <Label>Will you need visa sponsorship?</Label>
                <ChipGroup single label="Sponsorship" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "skip", label: "Prefer not to say" }]}
                  value={d.needs_sponsorship == null ? ["skip"] : [d.needs_sponsorship ? "yes" : "no"]}
                  onChange={(v) => set({ needs_sponsorship: v[0] === "yes" ? true : v[0] === "no" ? false : null })} />
              </div>
            </Step>
          )}
          {step === 7 && (
            <Step title="Your background" hint="Resume upload arrives with Resume Studio. For now, add a few details manually — or skip.">
              <Text id="headline" label="Professional headline" placeholder="e.g. Product designer focused on health tech" value={d.headline} onChange={(v) => set({ headline: v })} />
              <NumberField id="years" label="Years of relevant experience" value={d.years_experience} onChange={(v) => set({ years_experience: v })} />
              <div className="space-y-2"><Label htmlFor="skills">Key skills</Label><TagInput id="skills" value={d.skills ?? []} onChange={(v) => set({ skills: v })} placeholder="e.g. Figma, SQL, Python" /></div>
            </Step>
          )}
          {step === 8 && (
            <Step title="Review and confirm">
              <dl className="divide-y divide-border text-sm">
                {[
                  ["Name", d.full_name], ["Location", d.location],
                  ["Target roles", d.target_roles?.join(", ")], ["Industries", d.industries?.join(", ")],
                  ["Experience", d.experience_level && labelFor(EXPERIENCE, d.experience_level)],
                  ["Employment", d.employment_types?.map((v) => labelFor(EMPLOYMENT, v)).join(", ")],
                  ["Locations", d.preferred_locations?.join(", ")], ["Work modes", d.work_modes?.map((v) => labelFor(WORK_MODES, v)).join(", ")],
                  ["Salary", d.salary_min != null ? `${d.salary_currency} ${d.salary_min.toLocaleString()}${d.salary_max ? `–${d.salary_max.toLocaleString()}` : "+"} / ${d.salary_period}` : null],
                  ["Sponsorship", d.needs_sponsorship == null ? null : d.needs_sponsorship ? "Needed" : "Not needed"],
                  ["Skills", d.skills?.join(", ")],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v || <span className="font-normal text-muted-foreground">Not provided</span>}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-muted-foreground">You can change any of this later from your profile.</p>
            </Step>
          )}

          {error && <p role="alert" className="mt-6 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

          <div className="mt-8 flex items-center justify-between gap-3">
            <Button variant="ghost" disabled={step === 1 || saving} onClick={() => setStep((s) => s - 1)}>Back</Button>
            <div className="flex gap-2">
              {step >= 6 && step < 8 && <Button variant="outline" disabled={saving} onClick={next}>Skip</Button>}
              {step < 8 ? (
                <Button onClick={next} disabled={saving || salaryErr}>Next</Button>
              ) : (
                <Button onClick={finish} disabled={saving}><Check /> Confirm & continue</Button>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function Step({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-6 space-y-5">{children}</div>
    </div>
  );
}

function Text({ id, label, value, onChange, ...rest }: { id: string; label: string; value: string | null | undefined; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value ?? ""} maxLength={200} onChange={(e) => onChange(e.target.value)} className="h-11" {...rest} />
    </div>
  );
}

function NumberField({ id, label, value, onChange }: { id: string; label: string; value: number | null | undefined; onChange: (v: number | null) => void }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={0} inputMode="numeric" value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? null : Math.max(0, Number(e.target.value)))} className="h-11" />
    </div>
  );
}

function Select({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm capitalize">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
