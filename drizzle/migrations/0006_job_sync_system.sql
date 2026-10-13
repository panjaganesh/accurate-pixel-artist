ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS source_id uuid,
  ADD COLUMN IF NOT EXISTS external_id text,
  ADD COLUMN IF NOT EXISTS canonical_url text,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS missed_checks integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS content_hash text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deactivated_at timestamptz;
CREATE INDEX IF NOT EXISTS jobs_active_posted_idx ON public.jobs (is_active, posted_at DESC);
CREATE INDEX IF NOT EXISTS jobs_source_idx ON public.jobs (source_id);
CREATE INDEX IF NOT EXISTS jobs_canonical_url_idx ON public.jobs (canonical_url);

CREATE TABLE public.job_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('greenhouse','lever','remotive','arbeitnow','themuse','careers_page')),
  identifier text,
  careers_url text,
  enabled boolean NOT NULL DEFAULT true,
  us_only boolean NOT NULL DEFAULT true,
  request_delay_ms integer NOT NULL DEFAULT 1000 CHECK (request_delay_ms BETWEEN 0 AND 60000),
  last_run_at timestamptz,
  last_success_at timestamptz,
  last_status text,
  last_error text,
  consecutive_failures integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, identifier)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_sources TO authenticated;
GRANT ALL ON public.job_sources TO service_role;
ALTER TABLE public.job_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage sources" ON public.job_sources FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.job_sync_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  interval_minutes integer NOT NULL DEFAULT 15 CHECK (interval_minutes BETWEEN 15 AND 1440),
  missing_checks_to_expire integer NOT NULL DEFAULT 3 CHECK (missing_checks_to_expire BETWEEN 2 AND 20),
  next_run_at timestamptz NOT NULL DEFAULT now(),
  last_run_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.job_sync_settings TO authenticated;
GRANT ALL ON public.job_sync_settings TO service_role;
ALTER TABLE public.job_sync_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read settings" ON public.job_sync_settings FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update settings" ON public.job_sync_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.job_sync_settings (id) VALUES (1);

CREATE TABLE public.job_sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid REFERENCES public.job_sources(id) ON DELETE CASCADE,
  trigger text NOT NULL,
  status text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  fetched integer NOT NULL DEFAULT 0,
  new_count integer NOT NULL DEFAULT 0,
  updated_count integer NOT NULL DEFAULT 0,
  duplicate_count integer NOT NULL DEFAULT 0,
  expired_count integer NOT NULL DEFAULT 0,
  error text
);
CREATE INDEX job_sync_runs_source_idx ON public.job_sync_runs (source_id, started_at DESC);
GRANT SELECT ON public.job_sync_runs TO authenticated;
GRANT ALL ON public.job_sync_runs TO service_role;
ALTER TABLE public.job_sync_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read runs" ON public.job_sync_runs FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Atomic per-source lock so runs for one source never overlap.
CREATE OR REPLACE FUNCTION public.claim_job_source(_source_id uuid, _seconds integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.job_sources SET locked_until = now() + make_interval(secs => _seconds)
   WHERE id = _source_id AND (locked_until IS NULL OR locked_until < now());
  RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.claim_job_source(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_job_source(uuid, integer) TO service_role;

INSERT INTO public.job_sources (name, kind, identifier, careers_url) VALUES
 ('Remotive','remotive','remotive','https://remotive.com'),
 ('Arbeitnow','arbeitnow','arbeitnow','https://www.arbeitnow.com'),
 ('The Muse','themuse','themuse','https://www.themuse.com'),
 ('Stripe','greenhouse','stripe','https://stripe.com/jobs'),
 ('Airbnb','greenhouse','airbnb','https://careers.airbnb.com'),
 ('Discord','greenhouse','discord','https://discord.com/careers'),
 ('Palantir','lever','palantir','https://jobs.lever.co/palantir');

-- Link existing feed rows to their sources.
UPDATE public.jobs j SET source_id = s.id,
  external_id = regexp_replace(j.id, '^(remotive|arbeitnow|muse)-', ''),
  canonical_url = j.source_url, last_seen_at = now()
FROM public.job_sources s
WHERE j.is_demo = false AND s.name = j.source_name;

-- Owner account becomes the first admin.
INSERT INTO public.user_roles (user_id, role) VALUES ('6d79116d-fea4-48d4-820d-c190f2f5f058','admin') ON CONFLICT DO NOTHING;