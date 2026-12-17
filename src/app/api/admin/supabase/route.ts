import crypto from 'crypto';
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { DataService } from '@/services/data-service';

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();

  const envStatus = {
    hasUrl: Boolean(supabaseUrl && supabaseUrl.length > 5),
    hasAnonKey: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()),
    hasServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    url: supabaseUrl ? supabaseUrl.replace(/^(https?:\/\/)([^.]+)(.*)$/, '$1$2...') : '',
  };

  if (!envStatus.hasUrl || (!envStatus.hasAnonKey && !envStatus.hasServiceRole)) {
    return NextResponse.json({
      configured: false,
      connected: false,
      message: 'Supabase belum terkonfigurasi. Kunci API atau URL masih kosong.',
      env: envStatus,
    });
  }

  try {
    const supabase = createAdminClient();
    if (!supabase) {
      return NextResponse.json({
        configured: false,
        connected: false,
        message: 'Gagal membuat Supabase client.',
        env: envStatus,
      });
    }

    // Test query
    const { data: profileData, error: profileErr } = await supabase
      .from('profiles')
      .select('id, display_name')
      .limit(1)
      .maybeSingle();

    if (profileErr) {
      const isMissingTable =
        profileErr.code === '42P01' ||
        profileErr.code === 'PGRST205' ||
        profileErr.message?.toLowerCase().includes('relation') ||
        profileErr.message?.toLowerCase().includes('not exist') ||
        profileErr.message?.toLowerCase().includes('schema cache') ||
        profileErr.message?.toLowerCase().includes('could not find the table');

      return NextResponse.json({
        configured: true,
        connected: false,
        migrationNeeded: isMissingTable,
        error: isMissingTable
          ? 'Tabel database belum dibuat di Supabase. Silakan jalankan file SQL migrasi di SQL Editor Supabase.'
          : profileErr.message,
        env: envStatus,
      });
    }

    // Collect counts
    const [skillsCount, projectsCount, achievementsCount, experiencesCount] = await Promise.all([
      supabase.from('skills').select('id', { count: 'exact', head: true }),
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('achievements').select('id', { count: 'exact', head: true }),
      supabase.from('experiences').select('id', { count: 'exact', head: true }),
    ]);

    return NextResponse.json({
      configured: true,
      connected: true,
      message: 'Berhasil terhubung ke Supabase.',
      counts: {
        profileExists: Boolean(profileData),
        skills: skillsCount.count || 0,
        projects: projectsCount.count || 0,
        achievements: achievementsCount.count || 0,
        experiences: experiencesCount.count || 0,
      },
      env: envStatus,
    });
  } catch (err) {
    return NextResponse.json({
      configured: true,
      connected: false,
      error: err instanceof Error ? err.message : String(err),
      env: envStatus,
    });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = createAdminClient();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Supabase belum dikonfigurasi. Lengkapi NEXT_PUBLIC_SUPABASE_URL dan API key.' },
        { status: 400 }
      );
    }

    // Read payload, fallback to persisted disk JSON, then in-memory published content
    let content = DataService.getPublishedContent();
    try {
      const filePath = path.join(process.cwd(), 'data', 'published-content.json');
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        if (parsed?.published?.profile) {
          content = { ...content, ...parsed.published };
        }
      }
    } catch {}
    try {
      const body = await req.json();
      const incoming = body?.published || body?.draft || body;
      if (incoming && incoming.profile) {
        content = incoming;
      }
    } catch {
      // JSON body was empty or not provided, use disk/default content
    }

    const isUUID = (str?: string) =>
      Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

    // 1. Upsert Profile
    const profilePayload = {
      id: isUUID(content.profile?.id) ? content.profile.id : 'a0000000-0000-0000-0000-000000000001',
      display_name: content.profile.display_name,
      headline: content.profile.headline,
      short_bio: content.profile.short_bio,
      about_content: content.profile.about_content,
      profile_image_path: content.profile.profile_image_path,
      hero_image_path: content.profile.hero_image_path,
      tagline: content.profile.tagline,
      primary_cta_label: content.profile.primary_cta_label,
      primary_cta_target: content.profile.primary_cta_target,
      secondary_cta_label: content.profile.secondary_cta_label,
      secondary_cta_target: content.profile.secondary_cta_target,
      updated_at: new Date().toISOString(),
    };
    await supabase.from('profiles').upsert(profilePayload, { onConflict: 'id' });

    // 2. Upsert Section Settings
    if (content.sections && content.sections.length > 0) {
      const sectionsPayload = content.sections.map((s) => ({
        section_key: s.section_key,
        title: s.title,
        subtitle: s.subtitle,
        nav_label: s.nav_label,
        is_visible: s.is_visible,
        show_in_nav: s.show_in_nav,
        sort_order: s.sort_order,
        updated_at: new Date().toISOString(),
      }));
      await supabase.from('section_settings').upsert(sectionsPayload, { onConflict: 'section_key' });
    }

    // 3. Upsert All Skills (both active & inactive for all 3 majors)
    const allSkills = DataService.getDraftSkills();
    if (allSkills && allSkills.length > 0) {
      const skillsPayload = allSkills.map((sk) => ({
        name: sk.name,
        category: sk.category,
        description: sk.description || null,
        icon_name: sk.icon_name || null,
        proficiency_label: sk.proficiency_label || null,
        sort_order: sk.sort_order,
        is_visible: Boolean(sk.is_visible),
        updated_at: new Date().toISOString(),
      }));
      await supabase.from('skills').upsert(skillsPayload, { onConflict: 'name' });
    }

    // 4. Upsert Social Links
    if (content.socialLinks && content.socialLinks.length > 0) {
      const socialsPayload = content.socialLinks.map((soc) => ({
        platform: soc.platform,
        label: soc.label,
        url: soc.url,
        icon_name: soc.icon_name,
        sort_order: soc.sort_order,
        is_visible: soc.is_visible,
        updated_at: new Date().toISOString(),
      }));
      await supabase.from('social_links').upsert(socialsPayload, { onConflict: 'platform' });
    }

    // 5. Upsert Projects
    if (content.projects && content.projects.length > 0) {
      const projectsPayload = content.projects.map((p) => ({
        title: p.title,
        slug: p.slug,
        short_description: p.short_description,
        full_description: p.full_description,
        year: p.year,
        category: p.category,
        technologies: p.technologies || [],
        cover_image_path: p.cover_image_path,
        project_url: p.project_url || null,
        project_url_enabled: Boolean(p.project_url_enabled),
        is_featured: Boolean(p.is_featured),
        is_visible: Boolean(p.is_visible),
        sort_order: p.sort_order,
        publication_status: p.publication_status || 'published',
        updated_at: new Date().toISOString(),
      }));
      await supabase.from('projects').upsert(projectsPayload, { onConflict: 'slug' });
    }

    // 6. Upsert Achievements (preserve UUIDs + remove deleted rows safely)
    const achievements = Array.isArray(content.achievements)
      ? content.achievements
      : DataService.getDraftAchievements();
    const achievementsPayload = achievements.map((a, index) => ({
      id: isUUID(a.id) ? a.id : crypto.randomUUID(),
      title: a.title,
      organizer: a.organizer,
      achievement_date: a.achievement_date,
      description: a.description || '',
      image_path: typeof a.image_path === 'string' && a.image_path.trim() ? a.image_path.trim() : null,
      verification_url:
        typeof a.verification_url === 'string' && a.verification_url.trim()
          ? a.verification_url.trim()
          : null,
      category: a.category || 'Award',
      sort_order: a.sort_order ?? index + 1,
      is_visible: a.is_visible !== undefined ? Boolean(a.is_visible) : true,
      publication_status: a.publication_status || 'published',
      updated_at: new Date().toISOString(),
    }));

    const { data: existingAch, error: fetchAchErr } = await supabase
      .from('achievements')
      .select('id');
    if (fetchAchErr) {
      throw new Error(`Gagal membaca achievements di Supabase: ${fetchAchErr.message}`);
    }

    const keptIds = new Set(achievementsPayload.map((a) => a.id));
    const idsToDelete = (existingAch || [])
      .map((row: { id: string }) => row.id)
      .filter((id: string) => !keptIds.has(id));

    if (idsToDelete.length > 0) {
      const { error: delAchErr } = await supabase
        .from('achievements')
        .delete()
        .in('id', idsToDelete);
      if (delAchErr) {
        throw new Error(`Gagal menghapus achievements lama di Supabase: ${delAchErr.message}`);
      }
    }

    if (achievementsPayload.length > 0) {
      const { error: upsertAchErr } = await supabase
        .from('achievements')
        .upsert(achievementsPayload, { onConflict: 'id' });
      if (upsertAchErr) {
        throw new Error(`Gagal menyimpan achievements ke Supabase: ${upsertAchErr.message}`);
      }
    }

    // 7. Upsert Experiences
    const experiences = DataService.getDraftExperiences();
    if (experiences && experiences.length > 0) {
      await supabase.from('experiences').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      const experiencesPayload = experiences.map((e) => ({
        position: e.position,
        organization: e.organization,
        start_date: e.start_date,
        end_date: e.end_date || null,
        is_current: Boolean(e.is_current),
        description: e.description,
        responsibilities: e.responsibilities || [],
        logo_path: e.logo_path || null,
        sort_order: e.sort_order,
        is_visible: e.is_visible,
        publication_status: e.publication_status || 'published',
        updated_at: new Date().toISOString(),
      }));
      await supabase.from('experiences').insert(experiencesPayload);
    }

    // Revalidate public pages
    try {
      revalidatePath('/', 'page');
    } catch {
      // Revalidation warning can be safely caught
    }

    return NextResponse.json({
      success: true,
      message: 'Seluruh konten berhasil disinkronisasi ke database Supabase!',
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal sinkronisasi data ke Supabase' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const { url, anonKey, serviceRoleKey } = await req.json();
    if (!url || !anonKey) {
      return NextResponse.json({ error: 'URL dan Anon Key wajib diisi' }, { status: 400 });
    }

    const envPath = path.join(process.cwd(), '.env.local');
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf-8');
    }

    const updateOrAppend = (content: string, key: string, value: string) => {
      const regex = new RegExp(`^${key}=.*$`, 'm');
      if (regex.test(content)) {
        return content.replace(regex, `${key}=${value}`);
      }
      return `${content}\n${key}=${value}`;
    };

    let updated = updateOrAppend(envContent, 'NEXT_PUBLIC_SUPABASE_URL', url.trim());
    updated = updateOrAppend(updated, 'NEXT_PUBLIC_SUPABASE_ANON_KEY', anonKey.trim());
    if (serviceRoleKey) {
      updated = updateOrAppend(updated, 'SUPABASE_SERVICE_ROLE_KEY', serviceRoleKey.trim());
    }

    fs.writeFileSync(envPath, updated, 'utf-8');

    // Update process.env in-memory immediately
    process.env.NEXT_PUBLIC_SUPABASE_URL = url.trim();
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = anonKey.trim();
    if (serviceRoleKey) {
      process.env.SUPABASE_SERVICE_ROLE_KEY = serviceRoleKey.trim();
    }

    return NextResponse.json({
      success: true,
      message: 'Kredensial Supabase berhasil disimpan ke .env.local!',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menyimpan kredensial' },
      { status: 500 }
    );
  }
}
