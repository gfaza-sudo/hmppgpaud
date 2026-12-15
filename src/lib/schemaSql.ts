export const SUPABASE_SCHEMA_SQL = `-- Jalankan SQL ini di Supabase SQL Editor (https://supabase.com/dashboard)
-- Sistem Evaluasi Kinerja HMP PG-PAUD UNESA

create table if not exists public.departments (
  id text primary key,
  name text unique not null,
  description text default '',
  created_at timestamptz default now()
);

create table if not exists public.members (
  id text primary key,
  department_id text not null references public.departments(id) on delete cascade,
  name text not null,
  position text not null,
  created_at timestamptz default now()
);

create table if not exists public.department_evaluations (
  id uuid primary key default gen_random_uuid(),
  department_id text not null references public.departments(id) on delete cascade,
  responder_member_id text references public.members(id) on delete set null,
  score_proker int2 not null check (score_proker between 1 and 5),
  score_coordination int2 not null check (score_coordination between 1 and 5),
  score_communication int2 not null check (score_communication between 1 and 5),
  score_innovation int2 not null check (score_innovation between 1 and 5),
  score_impact int2 not null check (score_impact between 1 and 5),
  feedback text default '',
  created_at timestamptz default now()
);

create table if not exists public.personal_evaluations (
  id uuid primary key default gen_random_uuid(),
  member_id text not null references public.members(id) on delete cascade,
  department_id text not null references public.departments(id) on delete cascade,
  responder_member_id text references public.members(id) on delete set null,
  score_responsibility int2 check (score_responsibility is null or score_responsibility between 1 and 5),
  score_activity int2 check (score_activity is null or score_activity between 1 and 5),
  score_attitude int2 check (score_attitude is null or score_attitude between 1 and 5),
  score_teamwork int2 check (score_teamwork is null or score_teamwork between 1 and 5),
  score_initiative int2 check (score_initiative is null or score_initiative between 1 and 5),
  feedback text default '',
  created_at timestamptz default now()
);

create table if not exists public.app_settings (
  id text primary key,
  org_name text not null default 'HMP PG-PAUD UNESA',
  cabinet_name text default '',
  period text not null default '2025–2026',
  logo_url text default '',
  cabinet_logo_url text default '',
  hero_image_url text default '',
  thankyou_image_url text default '',
  layout_settings jsonb,
  admin_password_hash text default '',
  department_indicators jsonb,
  personal_indicators jsonb,
  score_labels jsonb,
  updated_at timestamptz default now()
);

alter table public.department_evaluations add column if not exists responder_member_id text references public.members(id) on delete set null;
alter table public.personal_evaluations add column if not exists responder_member_id text references public.members(id) on delete set null;
alter table public.personal_evaluations
  alter column score_responsibility drop not null,
  alter column score_activity drop not null,
  alter column score_attitude drop not null,
  alter column score_teamwork drop not null,
  alter column score_initiative drop not null;
alter table public.app_settings add column if not exists cabinet_name text default '';
alter table public.app_settings add column if not exists cabinet_logo_url text default '';
alter table public.app_settings add column if not exists hero_image_url text default '';
alter table public.app_settings add column if not exists thankyou_image_url text default '';
alter table public.app_settings add column if not exists layout_settings jsonb;
alter table public.app_settings add column if not exists department_indicators jsonb;
alter table public.app_settings add column if not exists personal_indicators jsonb;
alter table public.app_settings add column if not exists score_labels jsonb;

create index if not exists idx_members_department_id on public.members(department_id);
create index if not exists idx_dept_eval_department_id on public.department_evaluations(department_id);
create index if not exists idx_dept_eval_responder_id on public.department_evaluations(responder_member_id);
create index if not exists idx_personal_eval_member_id on public.personal_evaluations(member_id);
create index if not exists idx_personal_eval_department_id on public.personal_evaluations(department_id);
create index if not exists idx_personal_eval_responder_id on public.personal_evaluations(responder_member_id);

alter table public.departments enable row level security;
alter table public.members enable row level security;
alter table public.department_evaluations enable row level security;
alter table public.personal_evaluations enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "Allow public read departments" on public.departments;
drop policy if exists "Allow public insert departments" on public.departments;
drop policy if exists "Allow public update departments" on public.departments;
drop policy if exists "Allow public delete departments" on public.departments;

drop policy if exists "Allow public read members" on public.members;
drop policy if exists "Allow public insert members" on public.members;
drop policy if exists "Allow public update members" on public.members;
drop policy if exists "Allow public delete members" on public.members;

drop policy if exists "Allow public read department_evaluations" on public.department_evaluations;
drop policy if exists "Allow public insert department_evaluations" on public.department_evaluations;
drop policy if exists "Allow public delete department_evaluations" on public.department_evaluations;

drop policy if exists "Allow public read personal_evaluations" on public.personal_evaluations;
drop policy if exists "Allow public insert personal_evaluations" on public.personal_evaluations;
drop policy if exists "Allow public delete personal_evaluations" on public.personal_evaluations;

drop policy if exists "Allow public read app_settings" on public.app_settings;
drop policy if exists "Allow public insert app_settings" on public.app_settings;
drop policy if exists "Allow public update app_settings" on public.app_settings;

create policy "Allow public read departments" on public.departments for select using (true);
create policy "Allow public insert departments" on public.departments for insert with check (true);
create policy "Allow public update departments" on public.departments for update using (true) with check (true);
create policy "Allow public delete departments" on public.departments for delete using (true);

create policy "Allow public read members" on public.members for select using (true);
create policy "Allow public insert members" on public.members for insert with check (true);
create policy "Allow public update members" on public.members for update using (true) with check (true);
create policy "Allow public delete members" on public.members for delete using (true);

create policy "Allow public read department_evaluations" on public.department_evaluations for select using (true);
create policy "Allow public insert department_evaluations" on public.department_evaluations for insert with check (true);
create policy "Allow public delete department_evaluations" on public.department_evaluations for delete using (true);

create policy "Allow public read personal_evaluations" on public.personal_evaluations for select using (true);
create policy "Allow public insert personal_evaluations" on public.personal_evaluations for insert with check (true);
create policy "Allow public delete personal_evaluations" on public.personal_evaluations for delete using (true);

create policy "Allow public read app_settings" on public.app_settings for select using (true);
create policy "Allow public insert app_settings" on public.app_settings for insert with check (true);
create policy "Allow public update app_settings" on public.app_settings for update using (true) with check (true);

create table if not exists public.member_access (
  member_id text primary key references public.members(id) on delete cascade,
  password_hash text not null,
  is_active boolean not null default true,
  updated_at timestamptz default now()
);

alter table public.member_access enable row level security;

drop policy if exists "Allow public read member_access" on public.member_access;
drop policy if exists "Allow public insert member_access" on public.member_access;
drop policy if exists "Allow public update member_access" on public.member_access;
drop policy if exists "Allow public delete member_access" on public.member_access;

create policy "Allow public read member_access" on public.member_access for select using (true);
create policy "Allow public insert member_access" on public.member_access for insert with check (true);
create policy "Allow public update member_access" on public.member_access for update using (true) with check (true);
create policy "Allow public delete member_access" on public.member_access for delete using (true);`;

export const MEMBER_ACCESS_TABLE_SQL = `-- Tambah tabel akses dashboard anggota ke Supabase
create table if not exists public.member_access (
  member_id text primary key references public.members(id) on delete cascade,
  password_hash text not null,
  is_active boolean not null default true,
  updated_at timestamptz default now()
);

alter table public.member_access enable row level security;

drop policy if exists "Allow public read member_access" on public.member_access;
drop policy if exists "Allow public insert member_access" on public.member_access;
drop policy if exists "Allow public update member_access" on public.member_access;
drop policy if exists "Allow public delete member_access" on public.member_access;

create policy "Allow public read member_access" on public.member_access for select using (true);
create policy "Allow public insert member_access" on public.member_access for insert with check (true);
create policy "Allow public update member_access" on public.member_access for update using (true) with check (true);
create policy "Allow public delete member_access" on public.member_access for delete using (true);`;

export const RESPONDER_TRACKING_SQL = `-- Tambahkan kolom responder_member_id agar Admin dapat memantau pengisian & jawaban responder
alter table public.department_evaluations
  add column if not exists responder_member_id text references public.members(id) on delete set null;

alter table public.personal_evaluations
  add column if not exists responder_member_id text references public.members(id) on delete set null;

create index if not exists idx_dept_eval_responder_id on public.department_evaluations(responder_member_id);
create index if not exists idx_personal_eval_responder_id on public.personal_evaluations(responder_member_id);`;

export const APP_SETTINGS_LOGO_LAYOUT_SQL = `-- Tambahkan kolom nama kabinet, logo kabinet, dan pengaturan posisi logo/gambar ke app_settings
alter table public.app_settings
  add column if not exists cabinet_name text default '';

alter table public.app_settings
  add column if not exists cabinet_logo_url text default '';

alter table public.app_settings
  add column if not exists layout_settings jsonb;`;
