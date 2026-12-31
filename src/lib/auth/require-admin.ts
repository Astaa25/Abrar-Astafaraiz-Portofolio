import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export type RequireAdminResult =
  | {
      ok: true;
      user: User;
      supabase: SupabaseClient;
      proxyResponse?: NextResponse;
    }
  | {
      ok: false;
      status: 401 | 403 | 503;
      error: string;
      response: NextResponse;
    };

/**
 * Verifies both an active Supabase Auth session AND membership in `public.admin_roles`
 * (`role = 'admin'`) using the user's own cookie-backed session client (never service-role).
 */
export async function requireAdmin(request?: NextRequest): Promise<RequireAdminResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      ok: false,
      status: 503,
      error: 'Service Unavailable',
      response: NextResponse.json(
        { error: 'Layanan autentikasi belum dikonfigurasi.' },
        { status: 503 }
      ),
    };
  }

  let supabase: SupabaseClient | null = null;
  let proxyResponse: NextResponse | undefined;

  try {
    if (request) {
      proxyResponse = NextResponse.next({
        request: {
          headers: request.headers,
        },
      });

      supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            proxyResponse = NextResponse.next({
              request: {
                headers: request.headers,
              },
            });
            cookiesToSet.forEach(({ name, value, options }) => {
              proxyResponse!.cookies.set(name, value, options);
            });
          },
        },
      });
    } else {
      supabase = await createServerSupabaseClient();
    }

    if (!supabase) {
      return {
        ok: false,
        status: 503,
        error: 'Service Unavailable',
        response: NextResponse.json(
          { error: 'Gagal menginisialisasi sesi autentikasi.' },
          { status: 503 }
        ),
      };
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized',
        response: NextResponse.json(
          { error: 'Sesi login tidak ditemukan atau telah berakhir.' },
          { status: 401 }
        ),
      };
    }

    const { data: roleRow, error: roleError } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError || !roleRow) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden',
        response: NextResponse.json(
          { error: 'Akses ditolak. Akun tidak memiliki peran administrator.' },
          { status: 403 }
        ),
      };
    }

    return {
      ok: true,
      user,
      supabase,
      proxyResponse,
    };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'Unauthorized',
      response: NextResponse.json(
        { error: 'Autentikasi gagal diverifikasi.' },
        { status: 401 }
      ),
    };
  }
}

