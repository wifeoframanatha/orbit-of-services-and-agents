create policy "documents objects insert" on storage.objects for insert to authenticated with check (
  bucket_id = 'documents' and (
    ((storage.foldername(name))[1] = 'req' and public.can_access_request(((storage.foldername(name))[2])::uuid))
    or ((storage.foldername(name))[1] = 'company' and exists (select 1 from public.companies c where c.id::text = (storage.foldername(name))[2] and c.owner_id = auth.uid()))
    or ((storage.foldername(name))[1] = 'vendor' and (storage.foldername(name))[2] = public.my_vendor_id()::text)
  )
);
create policy "documents objects read" on storage.objects for select to authenticated using (
  bucket_id = 'documents' and (
    public.has_role(auth.uid(), 'admin')
    or exists (select 1 from public.documents d where d.file_path = storage.objects.name)
    or exists (select 1 from public.vendor_credentials vc where vc.file_path = storage.objects.name)
  )
);