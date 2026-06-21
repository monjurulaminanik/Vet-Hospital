-- Create the "vetcare" storage bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('vetcare', 'vetcare', true)
ON CONFLICT (id) DO NOTHING;

-- Policy to allow anyone to read files from this bucket
CREATE POLICY "Public Read Access" 
ON storage.objects FOR SELECT 
TO public 
USING (bucket_id = 'vetcare');

-- Policy to allow authenticated users to upload files
CREATE POLICY "Auth Insert Access" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'vetcare');

-- Policy to allow authenticated users to update their files
CREATE POLICY "Auth Update Access" 
ON storage.objects FOR UPDATE 
TO authenticated 
USING (bucket_id = 'vetcare');

-- Policy to allow authenticated users to delete files
CREATE POLICY "Auth Delete Access" 
ON storage.objects FOR DELETE 
TO authenticated 
USING (bucket_id = 'vetcare');
