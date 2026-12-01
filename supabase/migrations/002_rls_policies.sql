begin;

alter table public.profiles enable row level security;
alter table public.cars enable row level security;
alter table public.expirations enable row level security;
alter table public.maintenance enable row level security;
alter table public.expenses enable row level security;
alter table public.documents enable row level security;

revoke all on public.profiles, public.cars, public.expirations, public.maintenance,
  public.expenses, public.documents from public, anon, authenticated;
grant select, delete on public.profiles to authenticated;
grant insert (id, full_name), update (id, full_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.cars, public.expirations,
  public.maintenance, public.expenses to authenticated;
grant select, insert, delete on public.documents to authenticated;

create policy profile_owner on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy car_owner on public.cars for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy expiration_owner on public.expirations for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.cars where cars.id = expirations.car_id and cars.user_id = expirations.user_id
  ));

create policy maintenance_owner on public.maintenance for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.cars where cars.id = maintenance.car_id and cars.user_id = maintenance.user_id
  ));

create policy expense_owner on public.expenses for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.cars where cars.id = expenses.car_id and cars.user_id = expenses.user_id
  ));

create policy document_owner on public.documents for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.cars where cars.id = documents.car_id and cars.user_id = documents.user_id
  ));

commit;
