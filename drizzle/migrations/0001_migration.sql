create table public.jobs (
  id text primary key,
  title text not null,
  company text not null,
  location text,
  work_mode text,
  employment_type text,
  experience_level text,
  industry text,
  salary_min integer,
  salary_max integer,
  salary_currency text,
  salary_period text,
  posted_at timestamptz not null default now(),
  expires_at timestamptz,
  source_name text,
  source_url text,
  description text,
  responsibilities text[] not null default '{}',
  required_quals text[] not null default '{}',
  preferred_quals text[] not null default '{}',
  benefits text[] not null default '{}',
  skills text[] not null default '{}',
  sponsorship boolean,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.jobs to anon, authenticated;
grant all on public.jobs to service_role;
alter table public.jobs enable row level security;
create policy "jobs readable" on public.jobs for select to anon, authenticated using (true);
create policy "admins manage jobs" on public.jobs for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  user_id uuid not null,
  from_status text,
  to_status text not null,
  created_at timestamptz not null default now()
);
grant select, insert on public.application_events to authenticated;
grant all on public.application_events to service_role;
alter table public.application_events enable row level security;
create policy "own events read" on public.application_events for select to authenticated using (auth.uid() = user_id);
create policy "own events insert" on public.application_events for insert to authenticated with check (auth.uid() = user_id);

create or replace function public.log_application_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.application_events(application_id,user_id,from_status,to_status) values (new.id,new.user_id,null,new.status);
  elsif new.status is distinct from old.status then
    insert into public.application_events(application_id,user_id,from_status,to_status) values (new.id,new.user_id,old.status,new.status);
  end if;
  return new;
end; $$;
create trigger applications_status_log after insert or update on public.applications for each row execute function public.log_application_status();

create unique index applications_no_dupes on public.applications (user_id, lower(company), lower(title));
alter table public.applications add column resume_label text;

create table public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  params jsonb not null default '{}',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.saved_searches to authenticated;
grant all on public.saved_searches to service_role;
alter table public.saved_searches enable row level security;
create policy "own searches" on public.saved_searches for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.job_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  job_id text not null,
  reason text not null,
  details text,
  created_at timestamptz not null default now()
);
grant insert on public.job_reports to authenticated;
grant all on public.job_reports to service_role;
alter table public.job_reports enable row level security;
create policy "insert own report" on public.job_reports for insert to authenticated with check (auth.uid() = user_id);
create policy "admins read reports" on public.job_reports for select to authenticated using (public.has_role(auth.uid(),'admin'));
grant select on public.job_reports to authenticated;

insert into public.jobs (id,title,company,location,work_mode,employment_type,experience_level,industry,salary_min,salary_max,salary_currency,salary_period,posted_at,expires_at,source_name,source_url,description,responsibilities,required_quals,preferred_quals,benefits,skills,sponsorship) values
('nv-senior-product-designer','Senior Product Designer','Northvale','Remote, US','remote','full_time','senior','Technology',145000,170000,'USD','year',now()-interval '2 days',null,'Northvale Careers',null,'Lead end-to-end design for Northvale''s analytics workspace, partnering with product and engineering.',array['Own design for two product squads','Evolve the design system','Run usability studies'],array['5+ years product design','Strong Figma skills','Design systems experience'],array['Motion design','B2B SaaS background'],array['Health insurance','401(k) match','Home office stipend'],array['Figma','Design systems','User research','Prototyping'],true),
('lh-ux-designer-ii','UX Designer II','Lumen Health','Chicago, IL','hybrid','full_time','mid','Healthcare',110000,130000,'USD','year',now()-interval '4 days',null,'Lumen Health Jobs',null,'Design patient-facing experiences for scheduling and care navigation.',array['Design flows for patient app','Collaborate with clinicians','Prototype and test'],array['3+ years UX design','Portfolio of shipped work'],array['Healthcare experience','Accessibility expertise'],array['Medical, dental, vision','Hybrid schedule'],array['Figma','User research','Prototyping','Accessibility'],false),
('or-product-designer','Product Designer','Orbitry','Austin, TX','onsite','full_time','mid','Technology',null,null,null,null,now()-interval '9 days',null,'Orbitry',null,'Join a small team designing mobile tools for field technicians.',array['Design mobile workflows','Ship weekly with engineers'],array['2+ years product design','Mobile design experience'],array['iOS guidelines knowledge'],array['Equity','Lunch provided'],array['Figma','Mobile','Prototyping'],null),
('kb-frontend-engineer','Frontend Engineer','Keelbright','Remote, US','remote','full_time','mid','Finance',130000,155000,'USD','year',now()-interval '1 day',null,'Keelbright Careers',null,'Build fast, accessible interfaces for small-business banking.',array['Build React features','Improve performance','Write tests'],array['3+ years React and TypeScript','CSS expertise'],array['Fintech experience','Design system work'],array['Remote-first','Learning budget'],array['React','TypeScript','CSS','Testing'],true),
('kb-senior-backend','Senior Backend Engineer','Keelbright','New York, NY','hybrid','full_time','senior','Finance',170000,200000,'USD','year',now()-interval '6 days',null,'Keelbright Careers',null,'Design reliable payment services handling millions of transactions.',array['Design APIs','Own service reliability','Mentor engineers'],array['6+ years backend','Go or Java','PostgreSQL'],array['Payments domain'],array['Bonus','401(k)'],array['Go','PostgreSQL','APIs','Distributed systems'],true),
('cf-data-analyst','Data Analyst','Cobaltfield','Denver, CO','hybrid','full_time','entry','Retail',70000,85000,'USD','year',now()-interval '3 days',null,'Cobaltfield Jobs',null,'Turn store and e-commerce data into weekly insights for merchandising teams.',array['Build dashboards','Answer ad-hoc questions','Present findings'],array['SQL','Spreadsheet skills','Clear communication'],array['Python','Tableau'],array['Employee discount','PTO'],array['SQL','Excel','Tableau','Python'],false),
('cf-senior-data-scientist','Senior Data Scientist','Cobaltfield','Remote, US','remote','full_time','senior','Retail',150000,175000,'USD','year',now()-interval '12 days',null,'Cobaltfield Jobs',null,'Develop demand forecasting models across 400 stores.',array['Build forecasting models','Partner with planning'],array['5+ years data science','Python','Statistics'],array['Time-series forecasting'],array['Remote','Bonus'],array['Python','Machine learning','SQL','Statistics'],null),
('ms-pm','Product Manager','Meridian Schools','Remote, US','remote','full_time','mid','Education',115000,135000,'USD','year',now()-interval '5 days',null,'Meridian',null,'Shape tools that help teachers plan lessons and track progress.',array['Own roadmap for teacher tools','Interview educators','Write specs'],array['3+ years product management','Discovery experience'],array['EdTech background'],array['Summer Fridays','Health benefits'],array['Product strategy','User research','Roadmapping','Analytics'],false),
('ms-content-designer','Content Designer (Contract)','Meridian Schools','Remote','remote','contract','mid','Education',60,75,'USD','hour',now()-interval '15 days',null,'Meridian',null,'Six-month contract writing clear product copy for teacher tools.',array['Write UI copy','Build voice guidelines'],array['UX writing portfolio'],array['Education experience'],array[]::text[],array['UX writing','Content strategy','Figma'],false),
('ps-marketing-manager','Growth Marketing Manager','Pinestack','San Francisco, CA','hybrid','full_time','senior','Technology',140000,160000,'USD','year',now()-interval '8 days',null,'Pinestack',null,'Own paid and lifecycle channels for a developer tools startup.',array['Run acquisition experiments','Own lifecycle email'],array['5+ years growth marketing','Analytics skills'],array['Developer audience experience'],array['Equity','Commuter benefits'],array['Growth marketing','Analytics','SQL','Email marketing'],null),
('ps-design-intern','Product Design Intern','Pinestack','San Francisco, CA','onsite','internship','entry','Technology',40,45,'USD','hour',now()-interval '20 days',null,'Pinestack',null,'Summer internship working on real product features.',array['Design features with a mentor'],array['Design portfolio','Currently enrolled'],array[]::text[],array['Housing stipend'],array['Figma','Prototyping'],false),
('hw-nurse-informatics','Clinical Informatics Specialist','Harborwell Clinics','Boston, MA','hybrid','full_time','mid','Healthcare',95000,115000,'USD','year',now()-interval '7 days',null,'Harborwell',null,'Bridge clinical teams and EHR configuration.',array['Configure EHR workflows','Train staff'],array['RN license','EHR experience'],array['Epic certification'],array['Pension','Tuition support'],array['EHR','Training','Clinical workflows'],false),
('gl-ops-coordinator','Operations Coordinator (Part-time)','Greenlane Nonprofit','Chicago, IL','onsite','part_time','entry','Nonprofit',24,28,'USD','hour',now()-interval '2 days',null,'Greenlane',null,'Support program operations for a community food nonprofit.',array['Coordinate volunteers','Track inventory'],array['Organizational skills'],array['Spanish fluency'],array['Flexible hours'],array['Operations','Scheduling','Excel'],false),
('tv-staff-engineer','Staff Platform Engineer','Tidevault','Remote, Canada','remote','full_time','lead','Technology',210000,240000,'CAD','year',now()-interval '10 days',null,'Tidevault',null,'Lead platform architecture for a cloud backup company.',array['Set platform direction','Lead cross-team projects'],array['10+ years engineering','Kubernetes','Cloud infrastructure'],array['Storage systems'],array['Equity','Remote'],array['Kubernetes','Go','Cloud infrastructure','Distributed systems'],null),
('ar-ux-researcher','UX Researcher','Arcwell Media','London, UK','hybrid','full_time','mid','Media',55000,65000,'GBP','year',now()-interval '11 days',null,'Arcwell',null,'Lead research for streaming and news apps.',array['Plan and run studies','Synthesize insights'],array['3+ years UX research','Mixed methods'],array['Media industry'],array['25 days leave','Pension'],array['User research','Usability testing','Survey design'],true),
('qe-qa-engineer','QA Engineer','Quillerly','Remote, US','remote','full_time','mid','Technology',100000,120000,'USD','year',now()-interval '40 days',now()-interval '5 days','Quillerly',null,'Own test automation for a writing app. This listing has closed.',array['Build test suites'],array['Test automation experience'],array[]::text[],array['Remote'],array['Testing','Cypress','TypeScript'],false);