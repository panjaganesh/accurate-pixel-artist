CREATE TABLE public.base_resumes (
  user_id uuid PRIMARY KEY,
  content text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.base_resumes TO authenticated;
GRANT ALL ON public.base_resumes TO service_role;
ALTER TABLE public.base_resumes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own base resume" ON public.base_resumes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.tailored_resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  job_id text NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tailored_resumes TO authenticated;
GRANT ALL ON public.tailored_resumes TO service_role;
ALTER TABLE public.tailored_resumes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tailored resumes" ON public.tailored_resumes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);