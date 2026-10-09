import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { applicationsQuery, savedJobsQuery, type AppStatus, type Job } from "@/lib/jobs";

export function useSavedSet(userId: string) {
  const { data } = useQuery(savedJobsQuery(userId));
  return new Set((data ?? []).map((s) => s.job_id));
}

export function useToggleSave(userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ jobId, saved }: { jobId: string; saved: boolean }) => {
      if (saved) {
        const { error } = await supabase.from("saved_jobs").delete().eq("job_id", jobId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("saved_jobs").insert({ job_id: jobId, user_id: userId });
        if (error && error.code !== "23505") throw error;
      }
      return !saved;
    },
    onSuccess: (nowSaved) => {
      toast.success(nowSaved ? "Job saved" : "Removed from saved");
      qc.invalidateQueries({ queryKey: ["saved-jobs", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats", userId] });
    },
    onError: () => toast.error("Couldn't update saved jobs. Try again."),
  });
}

export function useTrackJob(userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ job, status }: { job: Job; status: AppStatus }) => {
      const { data: existing } = await supabase.from("applications").select("id,status").eq("job_id", job.id).maybeSingle();
      if (existing) {
        if (existing.status === status) return "unchanged" as const;
        const { error } = await supabase
          .from("applications")
          .update({ status, ...(status === "applied" ? { applied_on: new Date().toISOString().slice(0, 10) } : {}) })
          .eq("id", existing.id);
        if (error) throw error;
        return "updated" as const;
      }
      const { error } = await supabase.from("applications").insert({
        user_id: userId,
        job_id: job.id,
        title: job.title,
        company: job.company,
        status,
        source_url: job.source_url,
        ...(status === "applied" ? { applied_on: new Date().toISOString().slice(0, 10) } : {}),
      });
      if (error) {
        if (error.code === "23505") return "duplicate" as const;
        throw error;
      }
      return "created" as const;
    },
    onSuccess: (r, v) => {
      if (r === "duplicate") toast.info("You're already tracking this role.");
      else if (r === "unchanged") toast.info("Already in your tracker with that status.");
      else toast.success(v.status === "applied" ? "Marked as applied" : "Added to your tracker");
      qc.invalidateQueries({ queryKey: applicationsQuery(userId).queryKey });
      qc.invalidateQueries({ queryKey: ["dashboard-stats", userId] });
    },
    onError: () => toast.error("Couldn't update your tracker. Try again."),
  });
}
