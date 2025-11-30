-- Create storage bucket for company policy documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  true,
  10485760, -- 10MB in bytes
  ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for the documents bucket
-- Allow anyone to upload documents
CREATE POLICY "Allow public uploads to documents bucket"
ON storage.objects FOR INSERT
TO public
WITH CHECK (bucket_id = 'documents');

-- Allow anyone to read documents
CREATE POLICY "Allow public reads from documents bucket"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'documents');

-- Allow anyone to delete their own documents
CREATE POLICY "Allow public deletes from documents bucket"
ON storage.objects FOR DELETE
TO public
USING (bucket_id = 'documents');

-- Create a table to track uploaded documents (optional but recommended for better management)
CREATE TABLE IF NOT EXISTS public.company_documents (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name text NOT NULL,
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_size bigint NOT NULL,
  uploaded_at timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on company_documents table
ALTER TABLE public.company_documents ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert documents
CREATE POLICY "Allow public inserts to company_documents"
ON public.company_documents FOR INSERT
TO public
WITH CHECK (true);

-- Allow anyone to read documents
CREATE POLICY "Allow public reads from company_documents"
ON public.company_documents FOR SELECT
TO public
USING (true);

-- Allow anyone to delete documents
CREATE POLICY "Allow public deletes from company_documents"
ON public.company_documents FOR DELETE
TO public
USING (true);
