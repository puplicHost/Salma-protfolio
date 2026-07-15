-- Run this in Supabase SQL Editor (https://supabase.com/dashboard/project/dgcvibixbvtwqvteenil/sql/new)

-- 1. Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  project_url TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row Level Security
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- 3. Allow public read access
CREATE POLICY "Allow public read" ON projects
  FOR SELECT USING (true);

-- 4. Allow authenticated users (admin) full CRUD
CREATE POLICY "Allow authenticated insert" ON projects
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated update" ON projects
  FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated delete" ON projects
  FOR DELETE TO authenticated USING (true);

-- 5. Create storage bucket for project images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('project-images', 'project-images', true, 5242880, '{"image/*"}')
ON CONFLICT (id) DO NOTHING;

-- 6. Allow public read on storage
CREATE POLICY "Allow public read storage" ON storage.objects
  FOR SELECT USING (bucket_id = 'project-images');

-- 7. Allow authenticated users to upload/delete
CREATE POLICY "Allow authenticated upload storage" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'project-images');

CREATE POLICY "Allow authenticated delete storage" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'project-images');
