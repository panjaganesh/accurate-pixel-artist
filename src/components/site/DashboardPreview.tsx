import { Bookmark, MapPin, Sparkles } from "lucide-react";

const jobs = [
  { initials: "NV", title: "Senior Product Designer", company: "Northvale", loc: "Remote · US", pay: "$145k–$170k", match: 92, skills: ["Figma", "Design systems"] },
  { initials: "LH", title: "UX Designer II", company: "Lumen Health", loc: "Hybrid · Chicago", pay: "$110k–$130k", match: 84, skills: ["Research", "Prototyping"] },
  { initials: "OR", title: "Product Designer", company: "Orbitry", loc: "On-site · Austin", pay: "Not listed", match: 71, skills: ["Mobile", "Figma"] },
];

export function MatchRing({ value, size = 44 }: { value: number; size?: number }) {
  const r = 16, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} aria-label={`Estimated match ${value} of 100`}>
      <svg viewBox="0 0 40 40" className="h-full w-full -rotate-90">
        <circle cx="20" cy="20" r={r} className="fill-none stroke-mint" strokeWidth="4" />
        <circle cx="20" cy="20" r={r} className="fill-none stroke-primary" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{value}</span>
    </div>
  );
}

export function DashboardPreview() {
  return (
    <div className="rounded-2xl border border-border bg-app p-3 shadow-float" aria-label="Product preview">
      <div className="flex items-center gap-1.5 px-2 pb-3">
        <span className="h-2.5 w-2.5 rounded-full bg-border" />
        <span className="h-2.5 w-2.5 rounded-full bg-border" />
        <span className="h-2.5 w-2.5 rounded-full bg-border" />
        <span className="ml-3 text-xs text-muted-foreground">Recommended for you</span>
      </div>
      <div className="grid gap-3 md:grid-cols-[1fr_0.9fr]">
        <div className="space-y-2">
          {jobs.map((j, i) => (
            <div key={j.title} className={`flex gap-3 rounded-xl border bg-card p-3 ${i === 0 ? "border-primary ring-1 ring-primary/30" : "border-border"}`}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-mint text-xs font-bold text-accent-foreground">{j.initials}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{j.title}</p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{j.company} · {j.loc}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {j.skills.map((s) => <span key={s} className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{s}</span>)}
                </div>
              </div>
              <div className="flex flex-col items-end justify-between">
                <MatchRing value={j.match} size={38} />
                <Bookmark className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden rounded-xl border border-border bg-card p-4 md:block">
          <p className="text-xs text-muted-foreground">Why it matches</p>
          <p className="mt-1 font-display text-base font-semibold">Senior Product Designer</p>
          <div className="mt-4 space-y-3 text-xs">
            <div><p className="font-medium">Matched skills</p><p className="text-muted-foreground">Figma, design systems, user research</p></div>
            <div><p className="font-medium">Gaps</p><p className="text-muted-foreground">Motion design (preferred)</p></div>
            <div><p className="font-medium">Unknown</p><p className="text-muted-foreground">Visa sponsorship not stated</p></div>
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-mint p-3 text-xs text-accent-foreground">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Lead your resume with the design-system rollout to strengthen this application.
          </div>
        </div>
      </div>
      <p className="px-2 pt-2 text-[11px] text-muted-foreground">Illustrative example data.</p>
    </div>
  );
}
