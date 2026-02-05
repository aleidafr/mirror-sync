import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * DELETE /api/mirrors/[id]/folders/[folderId] - Remove a folder from a mirror
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; folderId: string } }
) {
  try {
    await db.mirrorFolder.delete({
      where: { id: params.folderId }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing folder:', error);
    return NextResponse.json(
      { error: 'Failed to remove folder' },
      { status: 500 }
    );
  }
}
