import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery, type Profile } from "@/lib/auth";
import { personalProfileSchema, type PersonalProfileValues } from "@/lib/personal-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const FIELDS: { key: keyof PersonalProfileValues; label: string; type: string; maxLength: number }[] = [
  { key: "full_name", label: "Full name", type: "text", maxLength: 120 },
  { key: "phone", label: "Phone", type: "tel", maxLength: 40 },
  { key: "location", label: "Location", type: "text", maxLength: 200 },
  { key: "linkedin_url", label: "LinkedIn URL", type: "url", maxLength: 2048 },
  { key: "portfolio_url", label: "Portfolio URL", type: "url", maxLength: 2048 },
];

export function PersonalProfileEditor({ profile, userId, email, onClose }: { profile: Profile | null; userId: string; email: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [values, setValues] = useState<PersonalProfileValues>({ full_name: profile?.full_name ?? "", phone: profile?.phone ?? "", location: profile?.location ?? "", linkedin_url: profile?.linkedin_url ?? "", portfolio_url: profile?.portfolio_url ?? "" });
  const [errors, setErrors] = useState<Partial<Record<keyof PersonalProfileValues, string>>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const result = personalProfileSchema.safeParse(values);
    if (!result.success) {
      const next: typeof errors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof PersonalProfileValues;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setError("");
    setSaving(true);
    try {
      const v = result.data;
      const { data, error: saveError } = await supabase.from("profiles").update({ full_name: v.full_name, phone: v.phone || null, location: v.location || null, linkedin_url: v.linkedin_url || null, portfolio_url: v.portfolio_url || null }).eq("id", userId).select("*").single();
      if (saveError) throw saveError;
      qc.setQueryData(profileQuery(userId).queryKey, data);
      await qc.invalidateQueries({ queryKey: profileQuery(userId).queryKey });
      onClose();
    } catch {
      setError("Your changes could not be saved. Please try again.");
      setSaving(false);
    }
  };

  return <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" onEscapeKeyDown={(event) => { if (saving) event.preventDefault(); }} onPointerDownOutside={(event) => { if (saving) event.preventDefault(); }}>
      <DialogHeader><DialogTitle>Edit Personal</DialogTitle><DialogDescription>Your personal contact details.</DialogDescription></DialogHeader>
      <form onSubmit={save} noValidate aria-busy={saving} className="space-y-4">
        <div className="space-y-1.5"><Label htmlFor="personal-email">Account email</Label><Input id="personal-email" type="email" value={email} readOnly className="bg-muted text-muted-foreground" /></div>
        {FIELDS.map(({ key, label, type, maxLength }) => <div key={key} className="space-y-1.5"><Label htmlFor={`personal-${key}`}>{label}</Label><Input id={`personal-${key}`} type={type} maxLength={maxLength} required={key === "full_name"} value={values[key]} disabled={saving} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `personal-${key}-error` : undefined} onChange={(event) => { setValues((old) => ({ ...old, [key]: event.target.value })); setErrors((old) => ({ ...old, [key]: undefined })); setError(""); }} />{errors[key] && <p id={`personal-${key}-error`} className="text-sm text-destructive" role="alert">{errors[key]}</p>}</div>)}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button><Button type="submit" disabled={saving}>{saving && <LoaderCircle className="motion-safe:animate-spin" />}{saving ? "Saving…" : "Save"}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}