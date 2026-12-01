begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Serializza l'inserimento dell'oggetto con l'eliminazione del relativo documento.
create function public.can_upload_document(object_path text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.documents
    where file_path = object_path and user_id = (select auth.uid()) for key share;
  return found;
end;
$$;
revoke execute on function public.can_upload_document(text) from public, anon, authenticated;
grant execute on function public.can_upload_document(text) to authenticated;

create policy document_object_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.can_upload_document(name));

create policy document_object_select on storage.objects for select to authenticated
  using (bucket_id = 'documents' and exists (
    select 1 from public.documents
    where documents.file_path = objects.name and documents.user_id = (select auth.uid())
  ));

create policy document_object_delete on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and exists (
    select 1 from public.documents
    where documents.file_path = objects.name and documents.user_id = (select auth.uid())
  ));

-- Storage API rimuove sia il file fisico sia i suoi metadati.
-- Anche le cancellazioni a cascata devono passare prima dalla Storage API.
create function public.require_document_file_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from storage.objects where bucket_id = 'documents' and name = old.file_path) then
    raise check_violation using message = 'Elimina prima il file da Supabase Storage.';
  end if;
  return old;
end;
$$;
revoke execute on function public.require_document_file_removed() from public, anon, authenticated;

create trigger require_document_file_removed after delete on public.documents
  for each row execute function public.require_document_file_removed();

commit;
