// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Schema for creating a new Run of Show document
const createRunOfShowSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  overview: z.any().optional(),
  stakeholders: z.any().optional(),
  workflow: z.any().optional(),
  timeline: z.any().optional(),
  qualityCheckpoints: z.any().optional(),
  metadata: z.any().optional(),
  status: z.enum(['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'PUBLISHED', 'ARCHIVED']).optional(),
});

// GET /api/run-of-show - List all Run of Show documents for current user
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const where: any = {
      userId: session.user.id,
    };

    if (status) {
      where.status = status;
    }

    const [documents, total] = await Promise.all([
      prisma.runOfShowDocument.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: {
          [sortBy]: sortOrder,
        },
        include: {
          _count: {
            select: {
              collaborators: true,
              versions: true,
              exports: true,
            },
          },
        },
      }),
      prisma.runOfShowDocument.count({ where }),
    ]);

    return NextResponse.json({
      documents,
      total,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Error fetching Run of Show documents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

// POST /api/run-of-show - Create a new Run of Show document
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = createRunOfShowSchema.parse(body);

    const document = await prisma.runOfShowDocument.create({
      data: {
        ...validatedData,
        userId: session.user.id,
        status: validatedData.status || 'DRAFT',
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

    // Update user's Run of Show experience (first get or create the user profile)
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id },
    });

    if (userProfile) {
      await prisma.runOfShowExperience.upsert({
        where: {
          userProfileId: userProfile.id,
        },
        update: {
          totalRunOfShowsCreated: {
            increment: 1,
          },
          lastRunOfShowCreatedAt: new Date(),
        },
        create: {
          userProfileId: userProfile.id,
          totalRunOfShowsCreated: 1,
          lastRunOfShowCreatedAt: new Date(),
        },
      });
    }

    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }
    
    console.error('Error creating Run of Show document:', error);
    return NextResponse.json(
      { error: 'Failed to create document' },
      { status: 500 }
    );
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
