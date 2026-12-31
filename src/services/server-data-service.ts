import fs from 'fs';
import path from 'path';
import { DataService } from '@/services/data-service';
import { WebsiteContent } from '@/types/content';
import { SiteSettingsMap } from '@/types/database';
import { createAdminClient } from '@/lib/supabase/admin';

export class ServerDataService {
  /**
   * Retrieves the published content on the server.
   * Priority:
   * 1. Supabase (if connected & configured)
   * 2. Local persisted JSON file (data/published-content.json)
   * 3. In-memory / Default DataService fallback
   */
  static async getPublishedContent(): Promise<WebsiteContent> {
    const fallback = DataService.getPublishedContent();

    // 0. Load persisted settings from disk if available
    let mergedSettings = fallback.settings;
    try {
      const filePath = path.join(process.cwd(), 'data', 'published-content.json');
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed?.published?.settings) {
          mergedSettings = {
            ...fallback.settings,
            ...parsed.published.settings,
            appearance: {
              ...fallback.settings.appearance,
              ...(parsed.published.settings.appearance || {}),
            },
            seo: {
              ...fallback.settings.seo,
              ...(parsed.published.settings.seo || {}),
            },
            contact_info: {
              ...fallback.settings.contact_info,
              ...(parsed.published.settings.contact_info || {}),
            },
          };
        }
      }
    } catch (err) {
      console.warn('Could not read disk settings, using fallback settings', err);
    }

    // 1. Try Supabase if configured
    if (process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) {
      try {
        const supabase = createAdminClient();
      if (supabase) {
        const { data: profile, error: profileErr } = await supabase
          .from('profiles')
          .select('*')
          .limit(1)
          .maybeSingle();

        if (profile && !profileErr) {
          const [skillsRes, projectsRes, achievementsRes, experiencesRes, socialsRes, sectionsRes, settingsRes] =
            await Promise.allSettled([
              supabase.from('skills').select('*').eq('is_visible', true).order('sort_order', { ascending: true }),
              supabase.from('projects').select('*').eq('is_visible', true).eq('publication_status', 'published').order('sort_order', { ascending: true }),
              supabase.from('achievements').select('*').eq('is_visible', true).eq('publication_status', 'published').order('sort_order', { ascending: true }),
              supabase.from('experiences').select('*').eq('is_visible', true).eq('publication_status', 'published').order('sort_order', { ascending: true }),
              supabase.from('social_links').select('*').eq('is_visible', true).order('sort_order', { ascending: true }),
              supabase.from('section_settings').select('*').order('sort_order', { ascending: true }),
              supabase.from('site_settings').select('*'),
            ]);

          const skills = (skillsRes.status === 'fulfilled' && skillsRes.value.data && skillsRes.value.data.length > 0)
            ? skillsRes.value.data
            : fallback.skills;

          const projects = (projectsRes.status === 'fulfilled' && projectsRes.value.data && projectsRes.value.data.length > 0)
            ? projectsRes.value.data
            : fallback.projects;

          const achievements =
            achievementsRes.status === 'fulfilled' &&
            !achievementsRes.value.error &&
            Array.isArray(achievementsRes.value.data)
              ? achievementsRes.value.data
              : fallback.achievements;

          const experiences = (experiencesRes.status === 'fulfilled' && experiencesRes.value.data && experiencesRes.value.data.length > 0)
            ? experiencesRes.value.data
            : fallback.experiences;

          const socialLinks = (socialsRes.status === 'fulfilled' && socialsRes.value.data && socialsRes.value.data.length > 0)
            ? socialsRes.value.data
            : fallback.socialLinks;

          const sections = (sectionsRes.status === 'fulfilled' && sectionsRes.value.data && sectionsRes.value.data.length > 0)
            ? sectionsRes.value.data
            : fallback.sections;

          if (settingsRes.status === 'fulfilled' && settingsRes.value.data && settingsRes.value.data.length > 0) {
            const settingsRecord = mergedSettings as unknown as Record<string, unknown>;
            settingsRes.value.data.forEach(
              (row: { setting_key?: keyof SiteSettingsMap; setting_value?: Record<string, unknown> }) => {
                if (row.setting_key && row.setting_value && typeof row.setting_value === 'object') {
                  const existing = settingsRecord[row.setting_key];
                  settingsRecord[row.setting_key] = {
                    ...(existing && typeof existing === 'object' ? (existing as Record<string, unknown>) : {}),
                    ...row.setting_value,
                  };
                }
              }
            );
          } else {
            // Load persistent settings from Supabase Storage bucket 'site-config'
            try {
              const { data: fileData, error: fileErr } = await supabase.storage
                .from('site-config')
                .download('settings.json');
              if (fileData && !fileErr) {
                const text = await fileData.text();
                const parsed = JSON.parse(text);
                if (parsed) {
                  mergedSettings = {
                    ...mergedSettings,
                    ...parsed,
                    appearance: {
                      ...mergedSettings.appearance,
                      ...(parsed.appearance || {}),
                    },
                    seo: {
                      ...mergedSettings.seo,
                      ...(parsed.seo || {}),
                    },
                    contact_info: {
                      ...mergedSettings.contact_info,
                      ...(parsed.contact_info || {}),
                    },
                  };
                }
              }
            } catch (storageErr) {
              console.warn('Supabase storage settings read skipped:', storageErr);
            }
          }

          return {
            profile: { ...fallback.profile, ...profile },
            skills,
            projects,
            achievements,
            experiences,
            socialLinks,
            sections,
            settings: mergedSettings,
            lastUpdated: new Date().toISOString(),
          };
        }
      }
      } catch (err) {
        console.warn('Supabase server fetch error, falling back to local file/memory store:', err);
      }
    }

    // 2. Try Local File Storage (data/published-content.json)
    try {
      const filePath = path.join(process.cwd(), 'data', 'published-content.json');
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && parsed.published && parsed.published.profile) {
          return {
            ...fallback,
            ...parsed.published,
            settings: mergedSettings,
          };
        }
      }
    } catch (err) {
      console.warn('Local file fetch error:', err);
    }

    // 3. Fallback to default in-memory content
    return {
      ...fallback,
      settings: mergedSettings,
    };
  }
}
