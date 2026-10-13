ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
COMMENT ON COLUMN public.profiles.phone IS 'Optional contact phone number provided by the profile owner.';