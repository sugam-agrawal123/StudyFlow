-- ============================================================================
-- StudyFlow - Supabase Storage Bucket & Security Policies
-- ============================================================================
-- Instructions:
-- Run this script in Supabase SQL Editor AFTER running `supabase/schema.sql`.
-- It creates a private bucket named `study-materials` with a 10 MB size limit
-- and restricts all file access strictly to the authenticated file owner.
-- ============================================================================

-- 1. Create the private bucket (idempotent upsert)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'study-materials',
    'study-materials',
    false, -- PRIVATE bucket: no public anonymous access
    10485760, -- 10 MB in bytes
    ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'image/jpeg',
        'image/png'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Object RLS Policies
-- All files MUST be stored under `<auth.uid()>/<filename>` so the first folder
-- segment matches the authenticated user's UUID.

DROP POLICY IF EXISTS "Users can read own study materials" ON storage.objects;
CREATE POLICY "Users can read own study materials"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'study-materials'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "Users can upload own study materials" ON storage.objects;
CREATE POLICY "Users can upload own study materials"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'study-materials'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "Users can update own study materials" ON storage.objects;
CREATE POLICY "Users can update own study materials"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'study-materials'
        AND (storage.foldername(name))[1] = auth.uid()::text
    )
    WITH CHECK (
        bucket_id = 'study-materials'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "Users can delete own study materials" ON storage.objects;
CREATE POLICY "Users can delete own study materials"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'study-materials'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );
