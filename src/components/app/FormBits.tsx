import { useState } from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function ChipGroup({ options, value, onChange, single, label }: { options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; single?: boolean; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(single ? [o.value] : on ? value.filter((v) => v !== o.value) : [...value, o.value])}
            className={cn(
              "min-h-11 rounded-xl border px-4 text-sm font-medium transition",
              on ? "border-primary bg-mint text-accent-foreground" : "border-border bg-card hover:border-primary/40",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function TagInput({ value, onChange, placeholder, id }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; id?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (t && !value.some((v) => v.toLowerCase() === t.toLowerCase()) && value.length < 25) onChange([...value, t.slice(0, 60)]);
    setDraft("");
  };
  return (
    <div>
      <Input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); }
        }}
        onBlur={add}
        placeholder={placeholder}
        className="h-11"
      />
      <p className="mt-1 text-xs text-muted-foreground">Press Enter to add.</p>
      {value.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-lg bg-mint py-1 pl-3 pr-1 text-sm text-accent-foreground">
              {v}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-primary/10" aria-label={`Remove ${v}`}>
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export const INDUSTRIES = ["Technology", "Healthcare", "Finance", "Education", "Retail", "Media", "Manufacturing", "Government", "Nonprofit", "Consulting"].map((v) => ({ value: v, label: v }));
export const EXPERIENCE = [
  { value: "entry", label: "Entry level" },
  { value: "mid", label: "Mid level" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead / Staff" },
  { value: "executive", label: "Director+" },
];
export const EMPLOYMENT = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
];
export const WORK_MODES = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
];
export const labelFor = (list: { value: string; label: string }[], v: string) => list.find((x) => x.value === v)?.label ?? v;
