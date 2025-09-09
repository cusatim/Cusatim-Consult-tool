import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { RunOfShowPublicView } from './RunOfShowPublicView';

interface SharePageProps {
  params: {
    token: string;
  };
}

async function getSharedDocument(token: string) {
  try {
    const document = await prisma.runOfShowDocument.findFirst({
      where: {
        shareToken: token,
        visibility: {
          in: ['TEAM', 'PUBLIC'],
        },
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            image: true,
          },
        },
        _count: {
          select: {
            collaborators: true,
            versions: true,
          },
        },
      },
    });

    if (!document) {
      return null;
    }

    return {
      id: document.id,
      title: document.title,
      description: document.description,
      overview: document.overview,
      stakeholders: document.stakeholders,
      workflow: document.workflow,
      timeline: document.timeline,
      qualityCheckpoints: document.qualityCheckpoints,
      status: document.status,
      visibility: document.visibility,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString(),
      author: document.user,
      stats: document._count,
    };
  } catch (error) {
    console.error('Error fetching shared document:', error);
    return null;
  }
}

export default async function SharePage({ params }: SharePageProps) {
  const document = await getSharedDocument(params.token);

  if (!document) {
    notFound();
  }

  return <RunOfShowPublicView document={document} />;
}

export async function generateMetadata({ params }: SharePageProps) {
  const document = await getSharedDocument(params.token);

  if (!document) {
    return {
      title: 'Document Not Found',
    };
  }

  return {
    title: `${document.title} - Shared Run of Show`,
    description: document.description || 'Shared process documentation',
    openGraph: {
      title: document.title,
      description: document.description || 'Shared process documentation',
      type: 'article',
    },
  };
}