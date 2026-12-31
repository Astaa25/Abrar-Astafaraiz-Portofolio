import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/require-admin';
import { DataService } from '@/services/data-service';
import { Achievement } from '@/types/database';
import { WebsiteContent } from '@/types/content';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface DiskContentStore {
  published?: Partial<WebsiteContent>;
  draft?: Partial<WebsiteContent>;
  lastPublishedAt?: string;
  [key: string]: unknown;
}

function readDiskStore(): DiskContentStore | null {
  try {
    const filePath = path.join(process.cwd(), 'data', 'published-content.json');
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as DiskContentStore;
    }
  } catch (err) {
    console.warn('Failed reading published-content.json in /api/achievements:', err);
  }
  return null;
}

function writeDiskAchievements(updater: (current: Achievement[]) => Achievement[]) {
  try {
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const filePath = path.join(dataDir, 'published-content.json');
    const existing: DiskContentStore = readDiskStore() || {};
    const baseList: Achievement[] = Array.isArray(existing?.published?.achievements)
      ? existing.published.achievements
      : Array.isArray(existing?.draft?.achievements)
      ? existing.draft.achievements
      : DataService.getDraftAchievements();

    const nextList = updater(baseList).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const now = new Date().toISOString();

    const merged = {
      ...existing,
      published: {
        ...(existing.published || {}),
        achievements: nextList,
        lastUpdated: now,
      },
      draft: {
        ...(existing.draft || {}),
        achievements: nextList,
      },
      lastPublishedAt: now,
    };

    fs.writeFileSync(filePath, JSON.stringify(merged, null, 2), 'utf-8');
    DataService.replaceLocalAchievements(nextList);
  } catch (fsErr) {
    console.warn('Local file write skipped in /api/achievements:', fsErr);
  }
}

function revalidatePortfolioPaths() {
  try {
    revalidatePath('/', 'page');
    revalidatePath('/', 'layout');
    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/achievements', 'page');
  } catch {}
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const supabase = createAdminClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('achievements')
        .select('*')
        .order('sort_order', { ascending: true });

      if (!error && Array.isArray(data)) {
        return NextResponse.json(
          { achievements: data, source: 'supabase' },
          {
            headers: {
              'Cache-Control': 'no-store, no-cache, max-age=0, must-revalidate',
            },
          }
        );
      }
    }

    const disk = readDiskStore();
    const list: Achievement[] = Array.isArray(disk?.published?.achievements)
      ? disk.published.achievements
      : DataService.getDraftAchievements();

    return NextResponse.json(
      { achievements: list, source: 'disk' },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, max-age=0, must-revalidate',
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: 'Gagal memuat daftar sertifikat.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const item = body?.achievement || body;

    if (!item?.title?.trim() || !item?.organizer?.trim()) {
      return NextResponse.json(
        { error: 'Judul dan penyelenggara sertifikat wajib diisi.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const id = item.id && UUID_REGEX.test(String(item.id)) ? String(item.id) : crypto.randomUUID();
    const normalizedImagePath =
      typeof item.image_path === 'string' && item.image_path.trim().length > 0
        ? item.image_path.trim()
        : null;
    const normalizedVerificationUrl =
      typeof item.verification_url === 'string' && item.verification_url.trim().length > 0
        ? item.verification_url.trim()
        : null;

    const payload: Achievement = {
      id,
      title: String(item.title).trim(),
      organizer: String(item.organizer).trim(),
      achievement_date:
        typeof item.achievement_date === 'string' && item.achievement_date.trim().length > 0
          ? item.achievement_date.trim()
          : new Date().getFullYear().toString(),
      description: typeof item.description === 'string' ? item.description.trim() : '',
      image_path: normalizedImagePath,
      verification_url: normalizedVerificationUrl,
      category: typeof item.category === 'string' && item.category.trim() ? item.category.trim() : 'Award',
      sort_order: Number.isFinite(Number(item.sort_order)) ? Number(item.sort_order) : 1,
      is_visible: item.is_visible !== undefined ? Boolean(item.is_visible) : true,
      publication_status: item.publication_status || 'published',
      created_at: item.created_at || now,
      updated_at: now,
    };

    let supabaseSaved = false;
    const supabase = createAdminClient();
    if (supabase) {
      const { error: sbError } = await supabase.from('achievements').upsert(
        {
          id: payload.id,
          title: payload.title,
          organizer: payload.organizer,
          achievement_date: payload.achievement_date,
          description: payload.description,
          image_path: payload.image_path,
          verification_url: payload.verification_url,
          category: payload.category,
          sort_order: payload.sort_order,
          is_visible: payload.is_visible,
          publication_status: payload.publication_status,
          updated_at: payload.updated_at,
        },
        { onConflict: 'id' }
      );

      if (sbError) {
        console.error('Supabase achievement upsert error:', sbError);
        return NextResponse.json(
          { error: 'Gagal menyimpan sertifikat ke database.' },
          { status: 500 }
        );
      }
      supabaseSaved = true;
    }

    writeDiskAchievements((current) => {
      const idx = current.findIndex((a) => a.id === payload.id || (item.id && a.id === item.id));
      if (idx >= 0) {
        const copy = [...current];
        copy[idx] = { ...copy[idx], ...payload };
        return copy;
      }
      return [...current, payload];
    });

    revalidatePortfolioPaths();

    return NextResponse.json({
      success: true,
      supabaseSaved,
      achievement: payload,
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan sertifikat.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    let id = req.nextUrl.searchParams.get('id')?.trim() || '';
    if (!id) {
      try {
        const body = await req.json();
        id = String(body?.id || '').trim();
      } catch {}
    }

    if (!id) {
      return NextResponse.json({ error: 'ID sertifikat wajib disertakan.' }, { status: 400 });
    }

    let supabaseDeleted = false;
    const supabase = createAdminClient();
    if (supabase && UUID_REGEX.test(id)) {
      const { error: sbError } = await supabase.from('achievements').delete().eq('id', id);
      if (sbError) {
        console.error('Supabase achievement delete error:', sbError);
        return NextResponse.json(
          { error: 'Gagal menghapus sertifikat di database.' },
          { status: 500 }
        );
      }
      supabaseDeleted = true;
    }

    writeDiskAchievements((current) => current.filter((a) => a.id !== id));
    revalidatePortfolioPaths();

    return NextResponse.json({
      success: true,
      supabaseDeleted,
      deletedId: id,
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal menghapus sertifikat.' },
      { status: 500 }
    );
  }
}
