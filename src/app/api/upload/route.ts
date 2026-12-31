import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireAdmin } from '@/lib/auth/require-admin';

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

interface DetectedImageType {
  mime: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'image/x-icon';
  ext: 'jpg' | 'png' | 'webp' | 'gif' | 'ico';
}

function detectImageMagicBytes(buf: Buffer): DetectedImageType | null {
  // Reject empty or suspiciously small buffers
  if (buf.byteLength < 6) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.byteLength >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // GIF: "GIF87a" or "GIF89a"
  const gifHeader = buf.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return { mime: 'image/gif', ext: 'gif' };
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buf.byteLength >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  // ICO: 00 00 01 00 + non-zero image count
  if (
    buf[0] === 0x00 &&
    buf[1] === 0x00 &&
    buf[2] === 0x01 &&
    buf[3] === 0x00 &&
    (buf[4] | (buf[5] << 8)) >= 1
  ) {
    return { mime: 'image/x-icon', ext: 'ico' };
  }

  return null;
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const contentLengthHeader = req.headers.get('content-length');
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      // Allow small multipart boundary overhead above 8 MB
      if (Number.isFinite(contentLength) && contentLength > MAX_UPLOAD_BYTES + 131072) {
        return NextResponse.json(
          { error: 'Ukuran file melebihi batas maksimum 8 MB.' },
          { status: 413 }
        );
      }
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const folder = String(formData.get('folder') || 'uploads');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Tidak ada file yang diunggah.' }, { status: 400 });
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: 'File kosong tidak diizinkan.' }, { status: 400 });
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file melebihi batas maksimum 8 MB.' },
        { status: 413 }
      );
    }

    const rawExt = (file.name.split('.').pop() || '').toLowerCase();
    const rawMime = (file.type || '').toLowerCase();

    // Explicitly reject SVG regardless of content
    if (rawExt === 'svg' || rawExt === 'svgz' || rawMime.includes('svg')) {
      return NextResponse.json(
        { error: 'File SVG tidak diizinkan demi keamanan. Gunakan JPEG, PNG, WebP, GIF, atau ICO.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    if (bytes.byteLength <= 0 || bytes.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran file melebihi batas maksimum 8 MB.' },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(bytes);
    const detected = detectImageMagicBytes(buffer);

    if (!detected) {
      return NextResponse.json(
        { error: 'Format biner file tidak valid. Hanya gambar JPEG, PNG, WebP, GIF, dan ICO asli yang diizinkan.' },
        { status: 400 }
      );
    }

    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '') || 'uploads';
    const cleanName = `${safeFolder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${detected.ext}`;

    // 1. Try Supabase Storage
    const supabase = createAdminClient();
    if (supabase) {
      try {
        const { data, error: uploadErr } = await supabase.storage
          .from('portfolio-assets')
          .upload(cleanName, buffer, {
            contentType: detected.mime,
            upsert: true,
          });

        if (!uploadErr && data) {
          const { data: publicData } = supabase.storage
            .from('portfolio-assets')
            .getPublicUrl(cleanName);

          return NextResponse.json({
            success: true,
            storagePath: publicData.publicUrl,
            name: cleanName,
            size: buffer.byteLength,
          });
        }
      } catch {
        // Fall through to local disk fallback
      }
    }

    // 2. Fallback to local disk (local development)
    try {
      const targetDir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      const localCleanName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${detected.ext}`;
      const filePath = path.join(targetDir, localCleanName);
      await fs.promises.writeFile(filePath, buffer);

      return NextResponse.json({
        success: true,
        storagePath: `/uploads/${localCleanName}`,
        name: localCleanName,
        size: buffer.byteLength,
      });
    } catch {
      const base64 = buffer.toString('base64');
      const dataUrl = `data:${detected.mime};base64,${base64}`;
      return NextResponse.json({
        success: true,
        storagePath: dataUrl,
        name: cleanName,
        size: buffer.byteLength,
      });
    }
  } catch {
    return NextResponse.json(
      { error: 'Gagal memproses upload file.' },
      { status: 500 }
    );
  }
}
