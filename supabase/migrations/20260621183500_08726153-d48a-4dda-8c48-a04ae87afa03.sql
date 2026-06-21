CREATE POLICY "vetcare staff read"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'vetcare' AND public.is_staff_or_admin(auth.uid()));

CREATE POLICY "vetcare staff write"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'vetcare' AND public.is_staff_or_admin(auth.uid()));

CREATE POLICY "vetcare staff update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'vetcare' AND public.is_staff_or_admin(auth.uid()));

CREATE POLICY "vetcare staff delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'vetcare' AND public.is_staff_or_admin(auth.uid()));
