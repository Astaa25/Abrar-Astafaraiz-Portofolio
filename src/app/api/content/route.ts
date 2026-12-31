import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { revalidatePath } from 'next/cache';
import { DataService } from '@/services/data-service';
import { ServerDataService } from '@/services/server-data-service';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/require-admin';
import {
  Achievement,
  Experience,
  Project,
  SectionSetting,
  Skill,
  SocialLink,
} from '@/types/database';

export async function GET() {
  try {
    const content = await ServerDataService.getPublishedContent();
    return NextResponse.json(content, {
      headers: {
        'Cache-Control': 'no-store, no-cache, max-age=0, must-revalidate',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal memuat konten publik.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    if (!body) {
      return NextResponse.json({ error: 'Data store tidak valid' }, { status: 400 });
    }

    const pub = body.published || body.draft || body;

    // Persist to local disk JSON file if writable (fallback)
    try {
      const dataDir = path.join(process.cwd(), 'data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const filePath = path.join(dataDir, 'published-content.json');
      fs.writeFileSync(filePath, JSON.stringify(body, null, 2), 'utf-8');
    } catch (fsErr) {
      // In serverless environments like Vercel, filesystem is read-only
      console.warn('Local file write skipped:', fsErr);
    }

    // Update in-memory store on server
    if (body.published || body.draft) {
      DataService.syncFromServerStore(body);
    }

    // Direct synchronization to Supabase database (Real-Time Source of Truth)
    const supabase = createAdminClient();
    if (supabase) {
      try {
        // 1. Profile
        if (pub.profile) {
          await supabase.from('profiles').upsert(
            {
              id: 'a0000000-0000-0000-0000-000000000001',
              display_name: pub.profile.display_name,
              headline: pub.profile.headline,
              short_bio: pub.profile.short_bio,
              about_content: pub.profile.about_content,
              profile_image_path: pub.profile.profile_image_path,
              hero_image_path: pub.profile.hero_image_path,
              tagline: pub.profile.tagline,
              primary_cta_label: pub.profile.primary_cta_label,
              primary_cta_target: pub.profile.primary_cta_target,
              secondary_cta_label: pub.profile.secondary_cta_label,
              secondary_cta_target: pub.profile.secondary_cta_target,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          );
        }

        // 2. Section Settings
        if (pub.sections && Array.isArray(pub.sections) && pub.sections.length > 0) {
          const sectionsPayload = pub.sections.map((s: SectionSetting) => ({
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

        // 3. Skills
        if (pub.skills && Array.isArray(pub.skills) && pub.skills.length > 0) {
          const skillsPayload = pub.skills.map((sk: Skill) => ({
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

        // 4. Social Links
        if (pub.socialLinks && Array.isArray(pub.socialLinks) && pub.socialLinks.length > 0) {
          const socialsPayload = pub.socialLinks.map((soc: SocialLink, index: number) => ({
            ...(soc.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(soc.id) ? { id: soc.id } : {}),
            platform: soc.platform,
            label: soc.label,
            url: soc.url,
            icon_name: soc.icon_name,
            sort_order: soc.sort_order ?? index + 1,
            is_visible: soc.is_visible !== undefined ? Boolean(soc.is_visible) : true,
            updated_at: new Date().toISOString(),
          }));
          await supabase.from('social_links').upsert(socialsPayload);
        }

        // 5. Projects
        if (pub.projects && Array.isArray(pub.projects)) {
          await supabase.from('projects').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          if (pub.projects.length > 0) {
            const projectsPayload = pub.projects.map((p: Project, index: number) => ({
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
              sort_order: p.sort_order ?? index + 1,
              publication_status: p.publication_status || 'published',
              updated_at: new Date().toISOString(),
            }));
            await supabase.from('projects').insert(projectsPayload);
          }
        }

        // 6. Achievements (Upsert current items + delete removed rows safely)
        if (pub.achievements && Array.isArray(pub.achievements)) {
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          const achievementsPayload = pub.achievements.map((a: Partial<Achievement>, index: number) => ({
            id: a.id && uuidRegex.test(a.id) ? a.id : crypto.randomUUID(),
            title: a.title || '',
            organizer: a.organizer || '',
            achievement_date: a.achievement_date || '',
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
            console.error('Supabase achievements fetch error in /api/content:', fetchAchErr);
          } else {
            const keptIds = new Set(achievementsPayload.map((a: { id: string }) => a.id));
            const idsToDelete = (existingAch || [])
              .map((row: { id: string }) => row.id)
              .filter((id: string) => !keptIds.has(id));

            if (idsToDelete.length > 0) {
              const { error: delAchErr } = await supabase
                .from('achievements')
                .delete()
                .in('id', idsToDelete);
              if (delAchErr) {
                console.error('Supabase achievements delete error in /api/content:', delAchErr);
              }
            }
          }

          if (achievementsPayload.length > 0) {
            const { error: upsertAchErr } = await supabase
              .from('achievements')
              .upsert(achievementsPayload, { onConflict: 'id' });
            if (upsertAchErr) {
              console.error('Supabase achievements upsert error in /api/content:', upsertAchErr);
            }
          }
        }

        // 7. Experiences
        if (pub.experiences && Array.isArray(pub.experiences)) {
          await supabase.from('experiences').delete().neq('id', '00000000-0000-0000-0000-000000000000');
          if (pub.experiences.length > 0) {
            const experiencesPayload = pub.experiences.map((e: Experience, index: number) => ({
              position: e.position,
              organization: e.organization,
              start_date: e.start_date,
              end_date: e.is_current ? null : e.end_date || null,
              is_current: Boolean(e.is_current),
              description: e.description || '',
              responsibilities: Array.isArray(e.responsibilities) ? e.responsibilities : [],
              logo_path: e.logo_path || null,
              sort_order: e.sort_order ?? index + 1,
              is_visible: e.is_visible !== undefined ? Boolean(e.is_visible) : true,
              publication_status: e.publication_status || 'published',
              updated_at: new Date().toISOString(),
            }));
            await supabase.from('experiences').insert(experiencesPayload);
          }
        }

        // 8. Settings (Persist to Supabase Storage site-config/settings.json)
        if (pub.settings) {
          try {
            await supabase.storage.createBucket('site-config', { public: true });
          } catch {}
          try {
            await supabase.storage
              .from('site-config')
              .upload('settings.json', Buffer.from(JSON.stringify(pub.settings, null, 2)), {
                contentType: 'application/json',
                upsert: true,
              });
          } catch (stErr) {
            console.warn('Supabase storage settings upload skipped in content route:', stErr);
          }
        }
      } catch (sbErr) {
        console.error('Supabase real-time sync error:', sbErr);
      }
    }

    // Invalidate cached pages so updates appear immediately without browser or CDN stale cache
    try {
      revalidatePath('/', 'page');
      revalidatePath('/', 'layout');
      revalidatePath('/admin', 'layout');
    } catch {
      // safe fallback
    }

    return NextResponse.json({
      success: true,
      message: 'Konten berhasil diperbarui dan disinkronkan ke Supabase secara langsung.',
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan konten ke server.' },
      { status: 500 }
    );
  }
}
