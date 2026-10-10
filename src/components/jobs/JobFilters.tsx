import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { EMPLOYMENT, EXPERIENCE, INDUSTRIES, WORK_MODES } from "@/components/app/FormBits";
import { list, type JobSearch } from "@/lib/jobs";

type Patch = (p: Partial<JobSearch>) => void;

function Multi({ title, field, options, search, patch }: { title: string; field: keyof JobSearch; options: { value: string; label: string }[]; search: JobSearch; patch: Patch }) {
  const current = list(search[field] as string | undefined);
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      <div className="space-y-1">
        {options.map((o) => {
          const id = `${field}-${o.value}`;
          const on = current.includes(o.value);
          return (
            <label key={o.value} htmlFor={id} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
              <Checkbox id={id} checked={on} onCheckedChange={() => {
                const next = on ? current.filter((v) => v !== o.value) : [...current, o.value];
                patch({ [field]: next.length ? next.join(",") : undefined });
              }} />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function JobFilters({ search, patch, companies, skills, hasProfile }: { search: JobSearch; patch: Patch; companies: string[]; skills: string[]; hasProfile: boolean }) {
  return (
    <div className="space-y-6">
      <Multi title="Work mode" field="mode" options={WORK_MODES} search={search} patch={patch} />
      <Multi title="Employment type" field="type" options={EMPLOYMENT} search={search} patch={patch} />
      <Multi title="Experience level" field="level" options={EXPERIENCE} search={search} patch={patch} />
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Minimum salary</legend>
        <div className="flex gap-2">
          <Input aria-label="Minimum salary" type="number" min={0} className="h-11" value={search.salaryMin ?? ""} onChange={(e) => patch({ salaryMin: e.target.value ? Number(e.target.value) : undefined })} placeholder="e.g. 100000" />
          <select aria-label="Currency" value={search.currency ?? ""} onChange={(e) => patch({ currency: e.target.value || undefined })} className="h-11 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Any</option>{["USD", "CAD", "GBP", "EUR"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Yearly amount. Jobs without salary are hidden when set.</p>
      </fieldset>
      <fieldset>
        <Label htmlFor="posted" className="mb-2 block text-sm font-semibold">Date posted</Label>
        <select id="posted" value={search.posted ?? ""} onChange={(e) => patch({ posted: e.target.value ? Number(e.target.value) : undefined })} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
          <option value="">Any time</option><option value="1">Past 24 hours</option><option value="7">Past week</option><option value="30">Past month</option>
        </select>
      </fieldset>
      <Multi title="Industry" field="industry" options={INDUSTRIES} search={search} patch={patch} />
      <Multi title="Company" field="company" options={companies.map((c) => ({ value: c, label: c }))} search={search} patch={patch} />
      <Multi title="Required skills" field="skills" options={skills.map((c) => ({ value: c, label: c }))} search={search} patch={patch} />
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
        <Checkbox checked={search.sponsorship === "yes"} onCheckedChange={(c) => patch({ sponsorship: c ? "yes" : undefined })} /> Offers visa sponsorship
      </label>
      {hasProfile && (
        <fieldset>
          <Label htmlFor="matchMin" className="mb-2 block text-sm font-semibold">Minimum match: {search.matchMin ?? 0}</Label>
          <input id="matchMin" type="range" min={0} max={100} step={10} value={search.matchMin ?? 0} onChange={(e) => patch({ matchMin: Number(e.target.value) || undefined })} className="w-full accent-primary" />
        </fieldset>
      )}
    </div>
  );
}
