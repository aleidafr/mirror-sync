import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * POST /api/mirrors/[id]/folders - Add a folder to a mirror
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { path: folderPath } = body;

    if (!folderPath) {
      return NextResponse.json(
        { error: 'Folder path is required' },
        { status: 400 }
      );
    }

    // Check if mirror exists
    const mirror = await db.mirror.findUnique({
      where: { id: params.id }
    });

    if (!mirror) {
      return NextResponse.json(
        { error: 'Mirror not found' },
        { status: 404 }
      );
    }

    // Create folder
    const folder = await db.mirrorFolder.create({
      data: {
        mirrorId: params.id,
        path: folderPath,
        isPrimary: false
      }
    });

    return NextResponse.json({ folder }, { status: 201 });
  } catch (error) {
    console.error('Error adding folder:', error);
    return NextResponse.json(
      { error: 'Failed to add folder' },
      { status: 500 }
    );
  }
}
