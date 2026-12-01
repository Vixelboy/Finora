-- =============================================================================
-- FINORA — Supabase PostgreSQL Schema (Idempotent & Production-Ready)
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> Run.
-- Aman dijalankan ulang tanpa error duplicate object.
-- =============================================================================

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

-- PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  theme text not null default 'system' check (theme in ('light','dark','system')),
  warn_levels int[] not null default '{70,90,100}',
  notif_prefs jsonb not null default '{"bills":true,"budget":true,"saving":true,"summary":true}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- KATEGORI (dinamis, per user)
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense')),
  name text not null check (length(trim(name)) > 0),
  period_type text check (period_type in ('daily','weekly','monthly')),
  color text default '#7C3AED',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind, name)
);

-- PEMASUKAN
create table if not exists public.incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.expense_categories(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  amount numeric(14,2) not null check (amount > 0),
  income_date date not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- TAGIHAN
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  amount numeric(14,2) not null check (amount > 0),
  due_date date not null,
  paid_amount numeric(14,2) not null default 0 check (paid_amount >= 0),
  status text not null default 'unpaid' check (status in ('unpaid','partial','paid')),
  recurring boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  alter table public.bills add constraint bills_user_name_due_uniq unique (user_id, name, due_date);
exception
  when duplicate_object then null;
end $$;

-- PENGELUARAN
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.expense_categories(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  amount numeric(14,2) not null check (amount > 0),
  expense_date date not null,
  period_type text not null default 'daily' check (period_type in ('daily','weekly','monthly')),
  is_mandatory boolean not null default false,
  note text,
  bill_id uuid references public.bills(id) on delete set null, -- terisi bila berasal dari pembayaran tagihan
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RIWAYAT PEMBAYARAN TAGIHAN
create table if not exists public.bill_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bill_id uuid not null references public.bills(id) on delete cascade,
  expense_id uuid unique references public.expenses(id) on delete set null,
  amount numeric(14,2) not null check (amount > 0),
  paid_at date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

-- PENGINGAT TABUNGAN
create table if not exists public.savings_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  target_amount numeric(14,2) check (target_amount is null or target_amount > 0),
  remind_date date not null,
  remind_time time not null default '09:00',
  frequency text not null default 'once' check (frequency in ('once','daily','weekly','monthly')),
  is_active boolean not null default true,
  status text not null default 'pending' check (status in ('pending','done','skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- BATAS ANGGARAN BULANAN
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid not null references public.expense_categories(id) on delete cascade,
  month int not null check (month between 1 and 12),
  year int not null check (year between 2000 and 2100),
  limit_amount numeric(14,2) not null check (limit_amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category_id, month, year)
);

-- NOTIFIKASI
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('bill_due','bill_overdue','budget','saving','summary')),
  title text not null,
  body text,
  is_read boolean not null default false,
  ref_key text, -- dedupe, mis. 'budget:<id>:2026-11:90'
  created_at timestamptz not null default now(),
  unique (user_id, ref_key)
);

-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------
create index if not exists idx_incomes_user_date on public.incomes (user_id, income_date desc);
create index if not exists idx_expenses_user_date on public.expenses (user_id, expense_date desc);
create index if not exists idx_expenses_user_cat on public.expenses (user_id, category_id);
create index if not exists idx_bills_user_due on public.bills (user_id, due_date);
create index if not exists idx_bill_payments_bill on public.bill_payments (bill_id);
create index if not exists idx_budgets_user_ym on public.budgets (user_id, year, month);
create index if not exists idx_notifications_user_read on public.notifications (user_id, is_read, created_at desc);
create index if not exists idx_savings_user_date on public.savings_reminders (user_id, remind_date);

-- -----------------------------------------------------------------------------
-- 3. TRIGGERS & BUSINESS LOGIC
-- -----------------------------------------------------------------------------

-- Auto updated_at
do $$
declare
  t text;
begin
  foreach t in array array['profiles','expense_categories','incomes','bills','expenses','savings_reminders','budgets']
  loop
    execute format('drop trigger if exists trg_%1$s_upd on public.%1$I', t);
    execute format('create trigger trg_%1$s_upd before update on public.%1$I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Konsistensi status tagihan dengan paid_amount
create or replace function public.bills_sync_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.paid_amount > new.amount then
    raise exception 'Nominal tagihan lebih kecil dari jumlah yang sudah dibayar';
  end if;
  new.status := case
    when new.paid_amount >= new.amount then 'paid'
    when new.paid_amount > 0 then 'partial'
    else 'unpaid'
  end;
  return new;
end;
$$;

drop trigger if exists trg_bills_sync on public.bills;
create trigger trg_bills_sync
  before insert or update on public.bills
  for each row execute function public.bills_sync_status();

-- Pembayaran tagihan: 1 pembayaran = 1 expense otomatis (tanpa double counting)
create or replace function public.on_bill_payment_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.bills;
  new_paid numeric;
  exp_id uuid;
begin
  select * into b from public.bills where id = new.bill_id and user_id = new.user_id for update;
  if not found then
    raise exception 'Tagihan tidak ditemukan';
  end if;
  if b.paid_amount + new.amount > b.amount then
    raise exception 'Pembayaran melebihi sisa tagihan';
  end if;

  insert into public.expenses (user_id, name, amount, expense_date, period_type, is_mandatory, note, bill_id)
  values (new.user_id, 'Bayar: ' || b.name, new.amount, new.paid_at, 'monthly', true, new.note, b.id)
  returning id into exp_id;

  new.expense_id := exp_id;
  new_paid := b.paid_amount + new.amount;

  update public.bills
  set paid_amount = new_paid,
      status = case when new_paid >= amount then 'paid' when new_paid > 0 then 'partial' else 'unpaid' end
  where id = b.id;

  return new;
end;
$$;

drop trigger if exists trg_bill_payment_ins on public.bill_payments;
create trigger trg_bill_payment_ins
  before insert on public.bill_payments
  for each row execute function public.on_bill_payment_insert();

create or replace function public.on_bill_payment_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.expense_id is not null then
    delete from public.expenses where id = old.expense_id;
  end if;

  update public.bills
  set paid_amount = greatest(paid_amount - old.amount, 0),
      status = case
        when greatest(paid_amount - old.amount, 0) >= amount then 'paid'
        when greatest(paid_amount - old.amount, 0) > 0 then 'partial'
        else 'unpaid'
      end
  where id = old.bill_id;

  return old;
end;
$$;

drop trigger if exists trg_bill_payment_del on public.bill_payments;
create trigger trg_bill_payment_del
  after delete on public.bill_payments
  for each row execute function public.on_bill_payment_delete();

-- View tagihan dengan status terlambat dinamis (security_invoker agar RLS aktif)
create or replace view public.bills_view
with (security_invoker = true) as
select
  b.*,
  (b.amount - b.paid_amount) as remaining,
  case
    when b.status <> 'paid' and b.due_date < current_date then 'overdue'
    else b.status
  end as display_status
from public.bills b;

grant select on public.bills_view to authenticated;

-- User baru: otomatis buat profil + kategori default
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;

  insert into public.expense_categories (user_id, kind, name, period_type)
  values
    (new.id,'income','Gaji',null),
    (new.id,'income','Uang saku',null),
    (new.id,'income','Bonus',null),
    (new.id,'income','Penghasilan tambahan',null),
    (new.id,'income','Lainnya',null),
    (new.id,'expense','Jajan','daily'),
    (new.id,'expense','Makan','daily'),
    (new.id,'expense','Minuman','daily'),
    (new.id,'expense','Transportasi','daily'),
    (new.id,'expense','Parkir','daily'),
    (new.id,'expense','Keperluan mendadak','daily'),
    (new.id,'expense','Sabun','weekly'),
    (new.id,'expense','Sampo','weekly'),
    (new.id,'expense','Skincare','weekly'),
    (new.id,'expense','Belanja mingguan','weekly'),
    (new.id,'expense','Kebutuhan rumah','weekly'),
    (new.id,'expense','Listrik','monthly'),
    (new.id,'expense','Air','monthly'),
    (new.id,'expense','Internet','monthly'),
    (new.id,'expense','Kebutuhan pribadi','monthly'),
    (new.id,'expense','Belanja bulanan','monthly'),
    (new.id,'expense','Lainnya','monthly')
  on conflict (user_id, kind, name) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profil & kategori awal jika sudah ada user di auth.users sebelum migration dijalankan
insert into public.profiles (id, full_name)
select u.id, coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(u.email, '@', 1))
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

insert into public.expense_categories (user_id, kind, name, period_type)
select u.id, c.kind, c.name, c.period_type
from auth.users u
cross join (values
  ('income','Gaji',null),
  ('income','Uang saku',null),
  ('income','Bonus',null),
  ('income','Penghasilan tambahan',null),
  ('income','Lainnya',null),
  ('expense','Jajan','daily'),
  ('expense','Makan','daily'),
  ('expense','Minuman','daily'),
  ('expense','Transportasi','daily'),
  ('expense','Parkir','daily'),
  ('expense','Keperluan mendadak','daily'),
  ('expense','Sabun','weekly'),
  ('expense','Sampo','weekly'),
  ('expense','Skincare','weekly'),
  ('expense','Belanja mingguan','weekly'),
  ('expense','Kebutuhan rumah','weekly'),
  ('expense','Listrik','monthly'),
  ('expense','Air','monthly'),
  ('expense','Internet','monthly'),
  ('expense','Kebutuhan pribadi','monthly'),
  ('expense','Belanja bulanan','monthly'),
  ('expense','Lainnya','monthly')
) as c(kind, name, period_type)
where not exists (select 1 from public.expense_categories ec where ec.user_id = u.id)
on conflict (user_id, kind, name) do nothing;

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "own profile select" on public.profiles;
create policy "own profile select" on public.profiles
  for select using (id = auth.uid());

drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

do $$
declare
  t text;
begin
  foreach t in array array['expense_categories','incomes','expenses','bills','bill_payments','savings_reminders','budgets','notifications']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%1$s_select" on public.%1$I', t);
    execute format('create policy "%1$s_select" on public.%1$I for select using (user_id = auth.uid())', t);
    execute format('drop policy if exists "%1$s_insert" on public.%1$I', t);
    execute format('create policy "%1$s_insert" on public.%1$I for insert with check (user_id = auth.uid())', t);
    execute format('drop policy if exists "%1$s_update" on public.%1$I', t);
    execute format('create policy "%1$s_update" on public.%1$I for update using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('drop policy if exists "%1$s_delete" on public.%1$I', t);
    execute format('create policy "%1$s_delete" on public.%1$I for delete using (user_id = auth.uid())', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 5. STORAGE (AVATARS)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatar read" on storage.objects;
create policy "avatar read" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatar write" on storage.objects;
create policy "avatar write" on storage.objects
  for insert with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatar update" on storage.objects;
create policy "avatar update" on storage.objects
  for update using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatar delete" on storage.objects;
create policy "avatar delete" on storage.objects
  for delete using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- -----------------------------------------------------------------------------
-- 6. RPC FUNCTIONS
-- -----------------------------------------------------------------------------
create or replace function public.my_balance()
returns numeric
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce((select sum(amount) from public.incomes where user_id = auth.uid()), 0)
       - coalesce((select sum(amount) from public.expenses where user_id = auth.uid()), 0);
$$;

grant execute on function public.my_balance() to authenticated;
