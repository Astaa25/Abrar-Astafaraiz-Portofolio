-- Supabase Migration: 20261231000000_security_hardening.sql
-- Purpose: Harden admin_roles, CMS table RLS policies (matched to live schema), and Storage bucket RLS policies

-- 1. Ensure admin_roles table exists with strict constraints & RLS enabled
CREATE TABLE IF NOT EXISTS public.admin_roles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

-- Remove any pre-existing policies on admin_roles before adding strict own-row SELECT
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public' AND tablename = 'admin_roles'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.admin_roles', pol.policyname);
    END LOOP;
END $$;

-- Seed owner account as admin (excludes legacy demo user)
INSERT INTO public.admin_roles (user_id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'astaabrar@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- Allow authenticated users to read ONLY their own row in admin_roles (no client INSERT/UPDATE/DELETE)
CREATE POLICY "Users can read own admin role"
    ON public.admin_roles
    FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- 2. Helper function to check admin membership cleanly without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_roles
        WHERE user_id = auth.uid()
          AND role = 'admin'
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 3. Harden RLS on all existing CMS tables (skips optional tables that do not exist in live DB)
DO $$
DECLARE
    tbl TEXT;
    pol RECORD;
    cms_tables TEXT[] := ARRAY[
        'profiles',
        'skills',
        'projects',
        'project_images',
        'achievements',
        'experiences',
        'social_links',
        'section_settings',
        'site_settings',
        'content_versions',
        'activity_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY cms_tables
    LOOP
        IF to_regclass('public.' || tbl) IS NOT NULL THEN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);

            -- Drop ALL existing policies on this CMS table so no legacy permissive policy remains
            FOR pol IN
                SELECT policyname
                FROM pg_policies
                WHERE schemaname = 'public' AND tablename = tbl
            LOOP
                EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
            END LOOP;

            -- Admin full access policy (requires membership in public.admin_roles)
            EXECUTE format(
                'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())',
                'Admins have full access to ' || tbl,
                tbl
            );
        END IF;
    END LOOP;
END $$;

-- Re-create clean public SELECT policies (strictly published & visible rows only) on live CMS tables
CREATE POLICY "Public profiles are viewable by everyone"
    ON public.profiles FOR SELECT
    USING (true);

CREATE POLICY "Public skills are viewable by everyone"
    ON public.skills FOR SELECT
    USING (is_visible = true);

CREATE POLICY "Public projects are viewable by everyone"
    ON public.projects FOR SELECT
    USING (publication_status = 'published' AND is_visible = true);

CREATE POLICY "Public project images are viewable by everyone"
    ON public.project_images FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM public.projects p
            WHERE p.id = public.project_images.project_id
              AND p.publication_status = 'published'
              AND p.is_visible = true
        )
    );

CREATE POLICY "Public achievements are viewable by everyone"
    ON public.achievements FOR SELECT
    USING (publication_status = 'published' AND is_visible = true);

CREATE POLICY "Public experiences are viewable by everyone"
    ON public.experiences FOR SELECT
    USING (publication_status = 'published' AND is_visible = true);

CREATE POLICY "Public social links are viewable by everyone"
    ON public.social_links FOR SELECT
    USING (is_visible = true);

CREATE POLICY "Public section settings are viewable by everyone"
    ON public.section_settings FOR SELECT
    USING (true);

DO $$
BEGIN
    IF to_regclass('public.site_settings') IS NOT NULL THEN
        EXECUTE 'CREATE POLICY "Public site settings are viewable by everyone" ON public.site_settings FOR SELECT USING (true)';
    END IF;
END $$;

-- 4. Harden Storage buckets (disallow SVG, enforce 8 MB limit, make site-config private) & storage.objects RLS
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/x-icon'],
    file_size_limit = 8388608
WHERE id = 'portfolio-assets';

UPDATE storage.buckets
SET public = false
WHERE id = 'site-config';

-- Drop any legacy policies on storage.objects before applying admin-only write policies
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'storage' AND tablename = 'objects'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.policyname);
    END LOOP;
END $$;

CREATE POLICY "Public read portfolio-assets"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'portfolio-assets');

CREATE POLICY "Admin write portfolio-assets"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'portfolio-assets' AND public.is_admin());

CREATE POLICY "Admin update portfolio-assets"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'portfolio-assets' AND public.is_admin())
    WITH CHECK (bucket_id = 'portfolio-assets' AND public.is_admin());

CREATE POLICY "Admin delete portfolio-assets"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'portfolio-assets' AND public.is_admin());

CREATE POLICY "Admin full access site-config"
    ON storage.objects FOR ALL
    TO authenticated
    USING (bucket_id = 'site-config' AND public.is_admin())
    WITH CHECK (bucket_id = 'site-config' AND public.is_admin());
