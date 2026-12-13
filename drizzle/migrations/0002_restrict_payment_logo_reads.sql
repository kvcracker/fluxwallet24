ALTER POLICY "auth read logos" ON storage.objects
USING (
  bucket_id = 'payment-logos'
  AND (
    (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
    OR (
      (SELECT auth.uid()) IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.payment_methods AS method
        WHERE method.logo_url = storage.objects.name
          AND method.is_active
      )
    )
  )
);
COMMENT ON POLICY "auth read logos" ON storage.objects IS
'Authenticated customers can read only logos linked to active payment methods; administrators can manage all payment logos. Unlinked and inactive-method files are not customer-readable.';