import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/mirrors/[id] - Get a single mirror
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const mirror = await db.mirror.findUnique({
      where: { id: params.id },
      include: {
        folders: {
          orderBy: { createdAt: 'asc' }
        },
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 50
        },
        conflicts: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!mirror) {
      return NextResponse.json(
        { error: 'Mirror not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ mirror });
  } catch (error) {
    console.error('Error fetching mirror:', error);
    return NextResponse.json(
      { error: 'Failed to fetch mirror' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/mirrors/[id] - Update a mirror
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { name, description, status } = body;

    const mirror = await db.mirror.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(status && { status })
      },
      include: {
        folders: true
      }
    });

    return NextResponse.json({ mirror });
  } catch (error) {
    console.error('Error updating mirror:', error);
    return NextResponse.json(
      { error: 'Failed to update mirror' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/mirrors/[id] - Delete a mirror
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await db.mirror.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting mirror:', error);
    return NextResponse.json(
      { error: 'Failed to delete mirror' },
      { status: 500 }
    );
  }
}
