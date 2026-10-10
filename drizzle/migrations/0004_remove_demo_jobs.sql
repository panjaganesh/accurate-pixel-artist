DELETE FROM public.saved_jobs WHERE job_id IN (SELECT id FROM public.jobs WHERE is_demo);
DELETE FROM public.ai_job_suggestions;
DELETE FROM public.jobs WHERE is_demo;
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;