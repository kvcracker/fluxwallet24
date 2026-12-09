
create policy "auth read logos" on storage.objects for select to authenticated using (bucket_id = 'payment-logos');
create policy "admin upload logos" on storage.objects for insert to authenticated with check (bucket_id = 'payment-logos' and public.has_role(auth.uid(),'admin'));
create policy "admin update logos" on storage.objects for update to authenticated using (bucket_id = 'payment-logos' and public.has_role(auth.uid(),'admin'));
create policy "admin delete logos" on storage.objects for delete to authenticated using (bucket_id = 'payment-logos' and public.has_role(auth.uid(),'admin'));
