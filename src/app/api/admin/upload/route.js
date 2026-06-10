import { isAdmin } from '@/lib/auth-helpers.js';
import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(request) {
  const isAuthorized = await isAdmin();
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') || formData.get('image');

    if (!file) {
      return NextResponse.json({ error: 'Tidak ada file yang diunggah' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Setup local upload directory fallback
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    // Generate unique safe filename
    const uniqueId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const cleanFilename = `${Date.now()}-${uniqueId}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filepath = path.join(uploadDir, cleanFilename);

    // Save locally
    await writeFile(filepath, buffer);
    const fileUrl = `/uploads/${cleanFilename}`;

    return NextResponse.json({
      success: true,
      url: fileUrl,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal memproses file upload' },
      { status: 500 }
    );
  }
}
