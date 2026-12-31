import { NextRequest, NextResponse } from 'next/server';
import { DataService } from '@/services/data-service';
import { requireAdmin } from '@/lib/auth/require-admin';

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const result = DataService.publishChanges();
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: 'Gagal mempublikasikan perubahan.' },
      { status: 500 }
    );
  }
}
