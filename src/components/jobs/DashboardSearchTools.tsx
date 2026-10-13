import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { jobSearchSchema, type JobSearch } from "@/lib/jobs";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function DashboardSearchTools({ userId, search, patch, restore }: { userId: string; search: JobSearch; patch: (p: Partial<JobSearch>) => void; restore: (p: JobSearch) => void }) {
  const { data: searches } = useQuery({ queryKey: ["saved-searches", userId], queryFn: async () => {
    const { data, error } = await supabase.from("saved_searches").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  } });
  const fields = Object.keys(jobSearchSchema.shape).filter((k) => !["sort", "page", "job"].includes(k)) as (keyof JobSearch)[];
  const chips = fields.filter((f) => search[f] != null && search[f] !== "");
  if (!searches?.length && !chips.length) return null;
  return <div className="mb-4 flex flex-wrap items-center gap-2">
    {searches?.length ? <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm">Saved searches</Button></DropdownMenuTrigger><DropdownMenuContent>{searches.map((s) => <DropdownMenuItem key={s.id} onSelect={() => restore(jobSearchSchema.parse(s.params))}>{s.name}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu> : null}
    {chips.map((f) => <Button key={f} size="sm" variant="secondary" className="h-auto min-h-8 max-w-full whitespace-normal rounded-md text-xs" onClick={() => patch({ [f]: undefined })} aria-label={`Remove filter ${f}`}>{String(search[f]).replaceAll(",", ", ")}<X /></Button>)}
  </div>;
}
