-- Bucket privado para os CVs em PDF (máx. 4 MB, só PDF).
-- Cada usuário guarda o próprio CV em "{user_id}/cv.pdf".
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('cvs', 'cvs', false, 4194304, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint

-- Policies do Storage: o usuário só mexe em arquivos dentro da pasta com o próprio id.
-- storage.foldername(name) quebra o caminho em pastas; [1] é a primeira ("{user_id}").
CREATE POLICY "cvs: dono lê" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'cvs' AND (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
CREATE POLICY "cvs: dono envia" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'cvs' AND (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
CREATE POLICY "cvs: dono substitui" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'cvs' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'cvs' AND (storage.foldername(name))[1] = (select auth.uid())::text);
