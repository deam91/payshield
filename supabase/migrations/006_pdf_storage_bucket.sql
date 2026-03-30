-- Create the pdfs storage bucket for invoice and contract PDFs
INSERT INTO storage.buckets (id, name, public)
VALUES ('pdfs', 'pdfs', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to their own folder
CREATE POLICY "Users can upload PDFs" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow authenticated users to update their own PDFs
CREATE POLICY "Users can update their PDFs" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow public read access (for download links)
CREATE POLICY "Public PDF read access" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'pdfs');
