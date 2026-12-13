ALTER POLICY "auth read logos" ON storage.objects USING (
 bucket_id = 'payment-logos'
 AND (
   owner_id = (SELECT auth.uid()::text)
   OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
 )
);
COMMENT ON POLICY "auth read logos" ON storage.objects IS 'Direct reads are restricted to the file owner or administrators. Shared payment-method logos are signed server-side only after authenticated payment-method visibility checks.';