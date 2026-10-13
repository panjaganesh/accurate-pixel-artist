import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(ctx: { supabase: any; userId: string }) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (!data) throw new Error("Forbidden: admin access required");
}

export const runJobSync = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ sourceId: z.string().uuid().optional(), onlyFailed: z.boolean().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { runSync } = await import("./job-sync.server");
    return runSync(supabaseAdmin, data.onlyFailed ? "retry" : "manual", data);
  });

export const testJobSource = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ sourceId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { fetchSource } = await import("./job-sync.server");
    const { data: s, error } = await supabaseAdmin.from("job_sources").select("*").eq("id", data.sourceId).single();
    if (error || !s) return { ok: false, error: "Source not found", raw: 0, kept: 0, sample: [] as string[] };
    try {
      const r = await fetchSource(s);
      return { ok: true, error: null, raw: r.raw, kept: r.jobs.length, sample: r.jobs.slice(0, 5).map((j) => `${j.title} — ${j.location ?? "?"}`) };
    } catch (e) {
      return { ok: false, error: (e as Error).message, raw: 0, kept: 0, sample: [] as string[] };
    }
  });
