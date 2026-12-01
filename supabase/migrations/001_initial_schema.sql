begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table public.cars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brand text not null check (char_length(btrim(brand)) between 1 and 80),
  model text not null check (char_length(btrim(model)) between 1 and 80),
  plate text not null check (plate ~ '^[A-Z0-9]{5,10}$'),
  year integer not null check (year >= 1886 and year <= extract(year from current_date) + 1),
  fuel_type text not null check (fuel_type in ('Benzina', 'Diesel', 'GPL', 'Metano', 'Ibrida', 'Elettrica', 'Altro')),
  mileage integer not null default 0 check (mileage between 0 and 9999999),
  color text check (char_length(color) <= 80),
  notes text check (char_length(notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, plate)
);

create table public.expirations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  car_id uuid not null,
  type text not null check (type in ('Assicurazione', 'Revisione', 'Bollo', 'Patente', 'Altro')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  due_date date not null check (isfinite(due_date)),
  amount numeric(12,2) check (amount between 0 and 9999999999.99),
  company text check (char_length(company) <= 120),
  notes text check (char_length(notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (car_id, user_id) references public.cars(id, user_id) on delete cascade
);

create table public.maintenance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  car_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null check (category in ('Tagliando', 'Cambio olio', 'Filtri', 'Pneumatici', 'Freni', 'Batteria', 'Riparazioni', 'Altro')),
  service_date date not null check (isfinite(service_date)),
  mileage integer check (mileage between 0 and 9999999),
  amount numeric(12,2) not null check (amount between 0 and 9999999999.99),
  workshop text check (char_length(workshop) <= 120),
  notes text check (char_length(notes) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (car_id, user_id) references public.cars(id, user_id) on delete cascade
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  car_id uuid not null,
  category text not null check (category in ('Carburante', 'Assicurazione', 'Bollo', 'Manutenzione', 'Riparazioni', 'Parcheggio', 'Pedaggi', 'Altro')),
  description text not null check (char_length(btrim(description)) between 1 and 300),
  amount numeric(12,2) not null check (amount between 0.01 and 9999999999.99),
  expense_date date not null check (isfinite(expense_date)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (car_id, user_id) references public.cars(id, user_id) on delete cascade
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  car_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  file_path text not null unique,
  file_type text not null check (file_type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  created_at timestamptz not null default now(),
  foreign key (car_id, user_id) references public.cars(id, user_id) on delete cascade,
  check (file_path = user_id::text || '/' || car_id::text || '/' || id::text ||
    case file_type when 'application/pdf' then '.pdf' when 'image/jpeg' then '.jpg'
      when 'image/png' then '.png' when 'image/webp' then '.webp' end)
);

create index cars_user_created_idx on public.cars(user_id, created_at desc, id);
create index expirations_user_date_idx on public.expirations(user_id, due_date, id);
create index maintenance_user_date_idx on public.maintenance(user_id, service_date desc, id);
create index expenses_user_date_idx on public.expenses(user_id, expense_date desc, id);
create index documents_user_created_idx on public.documents(user_id, created_at desc, id);
create index expirations_car_idx on public.expirations(car_id, user_id);
create index maintenance_car_idx on public.maintenance(car_id, user_id);
create index expenses_car_idx on public.expenses(car_id, user_id);
create index documents_car_idx on public.documents(car_id, user_id);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger cars_updated before update on public.cars
  for each row execute function public.set_updated_at();
create trigger expirations_updated before update on public.expirations
  for each row execute function public.set_updated_at();
create trigger maintenance_updated before update on public.maintenance
  for each row execute function public.set_updated_at();
create trigger expenses_updated before update on public.expenses
  for each row execute function public.set_updated_at();

create function public.create_user_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
    values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
    on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.create_user_profile() from public, anon, authenticated;
create trigger create_profile_after_signup after insert on auth.users
  for each row execute function public.create_user_profile();

insert into public.profiles (id, full_name)
select id, left(coalesce(raw_user_meta_data ->> 'full_name', ''), 120) from auth.users
on conflict (id) do nothing;

commit;
