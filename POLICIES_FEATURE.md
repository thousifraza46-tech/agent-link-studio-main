# Company Policies Upload Feature

## Overview
This feature allows companies to upload their rules and policies in PDF format. Documents are stored securely in Supabase Storage and can be managed through a user-friendly interface.

## Features
- ✅ PDF file upload (max 10MB per file)
- ✅ Multiple file upload support
- ✅ File validation (type and size)
- ✅ Company-based organization
- ✅ Document preview/download
- ✅ Document deletion
- ✅ Responsive design
- ✅ Toast notifications for user feedback

## Setup Instructions

### 1. Supabase Storage Setup

You need to set up a storage bucket in Supabase to store the PDF files.

#### Option A: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **Storage** in the left sidebar
3. Click **New Bucket**
4. Create a bucket with the following settings:
   - **Name**: `documents`
   - **Public bucket**: Enable this option
   - **File size limit**: 10MB (10485760 bytes)
   - **Allowed MIME types**: `application/pdf`
5. Click **Create Bucket**

#### Option B: Using SQL Migration

1. Go to **SQL Editor** in your Supabase dashboard
2. Run the SQL script located at: `supabase/migrations/20241129_create_documents_bucket.sql`
3. This will create:
   - The storage bucket
   - Storage policies for public access
   - Optional tracking table for document metadata

### 2. Environment Variables

Make sure your `.env` file contains the Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

### 3. Running the Application

```bash
npm install
npm run dev
```

### 4. Accessing the Feature

Navigate to `/policies` or click the "Upload Policies" link in the navigation menu.

## Usage

1. **Enter Company Name**: Start by entering your company name in the input field
2. **Upload Documents**: Click the upload area or drag-and-drop PDF files
3. **Manage Documents**: View, download, or delete uploaded documents
4. **View Documents**: Click the download icon to view/download any document

## File Structure

```
src/
  pages/
    CompanyPolicies.tsx          # Main policies upload page
  integrations/
    supabase/
      client.ts                   # Supabase client configuration
      types.ts                    # TypeScript types for Supabase
supabase/
  migrations/
    20241129_create_documents_bucket.sql  # Storage setup SQL
```

## Technical Details

### Storage Organization

Files are stored with the following path structure:
```
company-policies/{company_name}/{timestamp}_{filename}
```

Example:
```
company-policies/acme_corp/1701234567890_employee_handbook.pdf
```

### File Validation

- **Type**: Only PDF files (application/pdf)
- **Size**: Maximum 10MB per file
- **Naming**: Filenames are sanitized to remove special characters

### Security

- Public bucket allows read access to all documents
- Upload and delete operations are available to all users
- File size and type validation on client-side
- Server-side validation through Supabase storage policies

## Future Enhancements

- [ ] User authentication for private document storage
- [ ] Document categorization (HR policies, IT policies, etc.)
- [ ] Full-text search within PDFs
- [ ] Document versioning
- [ ] Expiry dates for documents
- [ ] Document approval workflow
- [ ] Analytics for document views/downloads

## Troubleshooting

### Upload Fails

1. Check if the storage bucket exists in Supabase
2. Verify the bucket name is exactly `documents`
3. Ensure the bucket is set to public
4. Check file size is under 10MB
5. Verify the file is a valid PDF

### Cannot View Documents

1. Ensure the bucket has public read access
2. Check browser console for errors
3. Verify the Supabase URL is correct

### Storage Policies Error

If you see RLS (Row Level Security) errors:
1. Go to Supabase Dashboard → Storage → Policies
2. Ensure the policies allow public INSERT, SELECT, and DELETE operations

## Support

For issues or questions, please check:
- Supabase documentation: https://supabase.com/docs/guides/storage
- Project issues on GitHub
