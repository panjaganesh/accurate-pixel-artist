import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Pencil, Plus, GraduationCap, BriefcaseBusiness, ShieldCheck, MapPin, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { EMPLOYMENT, EXPERIENCE, WORK_MODES, labelFor } from "@/components/app/FormBits";
import { profileQuery } from "@/lib/auth";
import { PersonalProfileEditor } from "@/components/app/PersonalProfileEditor";

export const Route = createFileRoute("/_authenticated/app/profile")({
  head: () => ({ meta: [
    { title: "Your Profile — CareerPilot" },
    { name: "description", content: "Your CareerPilot personal details, experience, education, skills and employment information." },
    { property: "og:title", content: "Your Profile — CareerPilot" },
    { property: "og:description", content: "Your personal career profile and saved job preferences." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery(context.user.id)),
  component: ProfilePage,
});

const SECTIONS = [
  { id: "personal", label: "Personal" },
  { id: "education", label: "Education" },
  { id: "work-experience", label: "Work Experience" },
  { id: "skills", label: "Skills" },
  { id: "equal-employment", label: "Equal Employment" },
];

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  return <div className="min-w-0"><dt className="mb-1 text-xs text-muted-foreground">{label}</dt><dd className="break-words text-sm font-medium">{value || <span className="font-normal text-muted-foreground">Not provided</span>}</dd></div>;
}

function ProfileSection({ id, title, children, onEdit }: { id: string; title: string; children: ReactNode; onEdit?: () => void }) {
  return <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-40 border-b border-border py-8 last:border-b-0 motion-safe:scroll-smooth">
    <div className="mb-6 flex items-center justify-between gap-3">
      <h2 id={`${id}-heading`} className="text-lg font-semibold">{title}</h2>
      {onEdit ? <Button variant="ghost" size="icon" className="rounded-md text-muted-foreground" aria-label={`Edit ${title}`} title={`Edit ${title}`} onClick={onEdit}><Pencil /></Button> : <Button variant="ghost" size="icon" className="rounded-md text-muted-foreground" asChild><Link to="/onboarding" aria-label={`Edit ${title}`} title={`Edit ${title}`}><Pencil /></Link></Button>}
    </div>
    {children}
  </section>;
}

function EmptySection({ title, icon: Icon, onAdd, timeline }: { title: string; icon: typeof Pencil; onAdd: () => void; timeline?: boolean }) {
  return <div className={timeline ? "relative ml-4 border-l border-border py-2 pl-8" : "flex flex-wrap items-center gap-4"}>
    <div className={timeline ? "absolute -left-4 top-1 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground" : "flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground"}><Icon className="h-4 w-4" /></div>
    <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-sm text-muted-foreground">No {title.toLowerCase()} added.</p><Button variant="outline" size="sm" className="rounded-md" onClick={onAdd} aria-label={`Add ${title}`}><Plus /> Add</Button></div>
  </div>;
}

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const { data: p } = useSuspenseQuery(profileQuery(user.id));
  const [active, setActive] = useState("personal");
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [editingPersonal, setEditingPersonal] = useState(false);
  const name = p?.full_name || "Your profile";
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <div className="-mx-4 -my-8 min-h-[calc(100vh-4rem)] bg-background md:-mx-6">
      <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-4 pt-8 pb-5"><h1 className="text-2xl font-bold">My Profile</h1><Button variant="outline" className="rounded-md" asChild><Link to="/onboarding"><Pencil /> Edit preferences</Link></Button></div>
        <nav aria-label="Profile sections" className="sticky top-16 z-20 -mx-5 flex flex-wrap gap-x-5 gap-y-1 border-b border-border bg-background px-5 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
          {SECTIONS.map(({ id, label }) => <a key={id} href={`#${id}`} onClick={(event) => { event.preventDefault(); setActive(id); document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" }); }} aria-current={active === id ? "location" : undefined} className={`flex min-h-12 items-center border-b-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active === id ? "border-primary text-accent-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</a>)}
        </nav>
        <ProfileSection id="personal" title="Personal" onEdit={() => setEditingPersonal(true)}>
          <div className="mb-7 flex items-start gap-4"><div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-mint text-xl font-semibold text-accent-foreground" aria-hidden="true">{initials}</div><div className="min-w-0"><h3 className="break-words text-xl font-semibold">{name}</h3>{p?.headline && <p className="mt-1 break-words text-sm text-muted-foreground">{p.headline}</p>}<div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">{p?.location && <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 shrink-0" />{p.location}</span>}{user.email && <span className="flex min-w-0 items-center gap-1.5"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="break-all">{user.email}</span></span>}</div></div></div>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <Detail label="Full name" value={p?.full_name} /><Detail label="Email" value={user.email} />
            <Detail label="Phone" value={p?.phone} />
            <Detail label="Location" value={p?.location} /><Detail label="Professional headline" value={p?.headline} />
            <Detail label="LinkedIn" value={p?.linkedin_url} /><Detail label="Portfolio" value={p?.portfolio_url} />
            <Detail label="Target roles" value={p?.target_roles.join(", ")} /><Detail label="Industries" value={p?.industries.join(", ")} />
            <Detail label="Preferred locations" value={p?.preferred_locations.join(", ")} /><Detail label="Work modes" value={p?.work_modes.map((v) => labelFor(WORK_MODES, v)).join(", ")} />
            <Detail label="Employment types" value={p?.employment_types.map((v) => labelFor(EMPLOYMENT, v)).join(", ")} /><Detail label="Salary expectations" value={p?.salary_min != null ? `${p.salary_currency} ${p.salary_min.toLocaleString()}${p.salary_max != null ? `–${p.salary_max.toLocaleString()}` : "+"} / ${p.salary_period}` : null} />
          </dl>
          {!p && <Button variant="outline" size="sm" className="mt-5 rounded-md" asChild><Link to="/onboarding"><Plus /> Add</Link></Button>}
        </ProfileSection>
        <ProfileSection id="education" title="Education" onEdit={() => setUnavailable("Education")}><EmptySection title="Education" icon={GraduationCap} timeline onAdd={() => setUnavailable("Education")} /></ProfileSection>
        <ProfileSection id="work-experience" title="Work Experience" onEdit={() => setUnavailable("Work Experience")}>
          {(p?.experience_level || p?.years_experience != null) && <dl className="mb-6 grid gap-5 sm:grid-cols-2"><Detail label="Experience level" value={p?.experience_level ? labelFor(EXPERIENCE, p.experience_level) : null} /><Detail label="Years of experience" value={p?.years_experience?.toString()} /></dl>}
          <EmptySection title="Work history" icon={BriefcaseBusiness} timeline onAdd={() => setUnavailable("Work Experience")} />
        </ProfileSection>
        <ProfileSection id="skills" title="Skills">{p?.skills.length ? <ul className="flex flex-wrap gap-2">{p.skills.map((skill) => <li key={skill} className="max-w-full break-words rounded-md border border-border bg-muted px-3 py-1 text-sm">{skill}</li>)}</ul> : <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-sm text-muted-foreground">No skills added.</p><Button variant="outline" size="sm" className="rounded-md" asChild><Link to="/onboarding" aria-label="Add Skills"><Plus /> Add</Link></Button></div>}</ProfileSection>
        <ProfileSection id="equal-employment" title="Equal Employment" onEdit={() => setUnavailable("Equal Employment")}>
          <EmptySection title="Equal employment details" icon={ShieldCheck} onAdd={() => setUnavailable("Equal Employment")} />
          {(p?.work_authorization || p?.needs_sponsorship != null) && <dl className="mt-6 grid gap-5 sm:grid-cols-2"><Detail label="Work authorization" value={p?.work_authorization} /><Detail label="Sponsorship" value={p?.needs_sponsorship == null ? null : p.needs_sponsorship ? "Needed" : "Not needed"} /></dl>}
        </ProfileSection>
      </div>
      {editingPersonal && <PersonalProfileEditor profile={p} userId={user.id} email={user.email ?? ""} onClose={() => setEditingPersonal(false)} />}
      <Dialog open={unavailable !== null} onOpenChange={(open) => { if (!open) setUnavailable(null); }}><DialogContent><DialogHeader><DialogTitle>{unavailable}</DialogTitle><DialogDescription>There are no saved records for this section. Adding and editing these details is not available in this layout-only update.</DialogDescription></DialogHeader><Button variant="outline" className="justify-self-end" onClick={() => setUnavailable(null)}>Close</Button></DialogContent></Dialog>
    </div>
  );
}
