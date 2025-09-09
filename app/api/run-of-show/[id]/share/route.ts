// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { nanoid } from 'nanoid';

// POST /api/run-of-show/[id]/share - Generate a share link
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { visibility = 'TEAM' } = body;

    // Check if user has permission to share
    const document = await prisma.runOfShowDocument.findFirst({
      where: {
        id: params.id,
        OR: [
          { userId: session.user.id },
          {
            collaborators: {
              some: {
                userId: session.user.id,
                role: { in: ['EDITOR', 'OWNER'] },
              },
            },
          },
        ],
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found or insufficient permissions' },
        { status: 403 }
      );
    }

    // Generate unique share token
    const shareToken = nanoid(20);

    // Update document with share settings
    const updatedDocument = await prisma.runOfShowDocument.update({
      where: { id: params.id },
      data: {
        shareToken,
        visibility,
      },
    });

    const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/share/run-of-show/${shareToken}`;

    return NextResponse.json({
      shareUrl,
      shareToken,
      visibility,
    });
  } catch (error) {
    console.error('Error generating share link:', error);
    return NextResponse.json(
      { error: 'Failed to generate share link' },
      { status: 500 }
    );
  }
}

// DELETE /api/run-of-show/[id]/share - Revoke share link
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user has permission to revoke share
    const document = await prisma.runOfShowDocument.findFirst({
      where: {
        id: params.id,
        OR: [
          { userId: session.user.id },
          {
            collaborators: {
              some: {
                userId: session.user.id,
                role: { in: ['EDITOR', 'OWNER'] },
              },
            },
          },
        ],
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found or insufficient permissions' },
        { status: 403 }
      );
    }

    // Remove share token and set to private
    await prisma.runOfShowDocument.update({
      where: { id: params.id },
      data: {
        shareToken: null,
        visibility: 'PRIVATE',
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error revoking share link:', error);
    return NextResponse.json(
      { error: 'Failed to revoke share link' },
      { status: 500 }
    );
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
