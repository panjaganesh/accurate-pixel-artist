import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { jobSearchSchema, type JobSearch } from "@/lib/jobs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function DashboardSearchTools({ userId, search, patch, restore }: { userId: string; search: JobSearch; patch: (p: Partial<JobSearch>) => void; restore: (p: JobSearch) => void }) {
  const qc = useQueryClient();
  const { data: searches } = useQuery({ queryKey: ["saved-searches", userId], queryFn: async () => {
    const { data, error } = await supabase.from("saved_searches").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  } });
  const save = async () => {
    const name = [search.q, search.location, search.mode].filter(Boolean).join(" · ") || "All jobs";
    const { job: _job, page: _page, ...params } = jobSearchSchema.parse(search);
    const { error } = await supabase.from("saved_searches").insert({ user_id: userId, name, params });
    if (error) { toast.error("Couldn't save this search."); return; }
    toast.success(`Saved search "${name}"`);
    qc.invalidateQueries({ queryKey: ["saved-searches", userId] });
  };
  const fields = Object.keys(jobSearchSchema.shape).filter((k) => !["sort", "page", "job"].includes(k)) as (keyof JobSearch)[];
  return <div className="mb-4 space-y-3">
    <div className="flex flex-wrap items-center gap-2"><Input aria-label="Search location" placeholder="City or state" value={search.location ?? ""} onChange={(e) => patch({ location: e.target.value || undefined })} className="h-9 w-full sm:w-52" />
      {searches?.length ? <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm">Saved searches</Button></DropdownMenuTrigger><DropdownMenuContent>{searches.map((s) => <DropdownMenuItem key={s.id} onSelect={() => restore(jobSearchSchema.parse(s.params))}>{s.name}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu> : null}
      <Button variant="outline" size="sm" onClick={save}><BookmarkPlus />Save search</Button>
    </div>
    <div className="flex flex-wrap gap-2">{fields.filter((f) => search[f] != null && search[f] !== "").map((f) => <Button key={f} size="sm" variant="secondary" className="h-auto min-h-8 max-w-full whitespace-normal rounded-md text-xs" onClick={() => patch({ [f]: undefined })} aria-label={`Remove filter ${f}`}>{String(search[f]).replaceAll(",", ", ")}<X /></Button>)}</div>
  </div>;
}