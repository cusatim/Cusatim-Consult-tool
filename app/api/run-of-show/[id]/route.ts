// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Schema for updating a Run of Show document
const updateRunOfShowSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  overview: z.any().optional(),
  stakeholders: z.any().optional(),
  workflow: z.any().optional(),
  timeline: z.any().optional(),
  qualityCheckpoints: z.any().optional(),
  metadata: z.any().optional(),
  status: z.enum(['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'PUBLISHED', 'ARCHIVED']).optional(),
  completedAt: z.string().datetime().optional(),
  publishedAt: z.string().datetime().optional(),
});

// GET /api/run-of-show/[id] - Get a specific Run of Show document
export async function GET(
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

    const document = await prisma.runOfShowDocument.findFirst({
      where: {
        id: params.id,
        OR: [
          { userId: session.user.id },
          {
            collaborators: {
              some: {
                userId: session.user.id,
              },
            },
          },
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        collaborators: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
              },
            },
          },
        },
        conversations: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        versions: {
          orderBy: {
            versionNumber: 'desc',
          },
          take: 5,
        },
        exports: {
          where: {
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: new Date() } },
            ],
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    // Update last accessed timestamp
    await prisma.runOfShowDocument.update({
      where: { id: params.id },
      data: { lastAccessedAt: new Date() },
    });

    return NextResponse.json(document);
  } catch (error) {
    console.error('Error fetching Run of Show document:', error);
    return NextResponse.json(
      { error: 'Failed to fetch document' },
      { status: 500 }
    );
  }
}

// PATCH /api/run-of-show/[id] - Update a Run of Show document
export async function PATCH(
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

    // Check if user has permission to edit
    const existingDoc = await prisma.runOfShowDocument.findFirst({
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

    if (!existingDoc) {
      return NextResponse.json(
        { error: 'Document not found or insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = updateRunOfShowSchema.parse(body);

    // Create a version snapshot before updating
    const currentVersion = await prisma.runOfShowVersion.findFirst({
      where: { documentId: params.id },
      orderBy: { versionNumber: 'desc' },
    });

    const nextVersionNumber = (currentVersion?.versionNumber || 0) + 1;

    await prisma.runOfShowVersion.create({
      data: {
        documentId: params.id,
        versionNumber: nextVersionNumber,
        content: {
          title: existingDoc.title,
          description: existingDoc.description,
          overview: existingDoc.overview,
          stakeholders: existingDoc.stakeholders,
          workflow: existingDoc.workflow,
          timeline: existingDoc.timeline,
          qualityCheckpoints: existingDoc.qualityCheckpoints,
        },
        changesSummary: `Version ${nextVersionNumber} - Updated by ${session.user.name || session.user.email}`,
        createdBy: session.user.id,
      },
    });

    // Update the document
    const updatedDocument = await prisma.runOfShowDocument.update({
      where: { id: params.id },
      data: {
        ...validatedData,
        completedAt: validatedData.completedAt ? new Date(validatedData.completedAt) : undefined,
        publishedAt: validatedData.publishedAt ? new Date(validatedData.publishedAt) : undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    });

    // Update Run of Show experience if status changed to PUBLISHED
    if (validatedData.status === 'PUBLISHED' && existingDoc.status !== 'PUBLISHED') {
      const userProfile = await prisma.userProfile.findUnique({
        where: { userId: session.user.id },
      });

      if (userProfile) {
        await prisma.runOfShowExperience.upsert({
          where: { userProfileId: userProfile.id },
          update: {
            totalRunOfShowsPublished: {
              increment: 1,
            },
          },
          create: {
            userProfileId: userProfile.id,
            totalRunOfShowsPublished: 1,
          },
        });
      }
    }

    return NextResponse.json(updatedDocument);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }
    
    console.error('Error updating Run of Show document:', error);
    return NextResponse.json(
      { error: 'Failed to update document' },
      { status: 500 }
    );
  }
}

// DELETE /api/run-of-show/[id] - Delete a Run of Show document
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

    // Only owner can delete
    const document = await prisma.runOfShowDocument.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found or insufficient permissions' },
        { status: 403 }
      );
    }

    // Delete the document (cascades to related records)
    await prisma.runOfShowDocument.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting Run of Show document:', error);
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 }
    );
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
