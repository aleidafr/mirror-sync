import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/mirrors - Get all mirrors
 */
export async function GET() {
  try {
    const mirrors = await db.mirror.findMany({
      include: {
        folders: true,
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        conflicts: {
          where: { resolved: false },
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ mirrors });
  } catch (error) {
    console.error('Error fetching mirrors:', error);
    return NextResponse.json(
      { error: 'Failed to fetch mirrors' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/mirrors - Create a new mirror
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, folders } = body;

    if (!name || !folders || !Array.isArray(folders)) {
      return NextResponse.json(
        { error: 'Name and folders are required' },
        { status: 400 }
      );
    }

    // Validate at least 2 folders
    if (folders.length < 2) {
      return NextResponse.json(
        { error: 'At least 2 folders are required for a mirror' },
        { status: 400 }
      );
    }

    // Create mirror with folders
    const mirror = await db.mirror.create({
      data: {
        name,
        description,
        folders: {
          create: folders.map((path: string, index: number) => ({
            path,
            isPrimary: index === 0
          }))
        }
      },
      include: {
        folders: true
      }
    });

    return NextResponse.json({ mirror }, { status: 201 });
  } catch (error) {
    console.error('Error creating mirror:', error);
    return NextResponse.json(
      { error: 'Failed to create mirror' },
      { status: 500 }
    );
  }
}
