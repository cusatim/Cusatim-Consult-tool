// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { PDFExportService, PDFExportOptions } from '@/lib/services/pdf-export.service';

// POST /api/run-of-show/[id]/export - Export Run of Show as PDF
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

    // Get export options from request
    const body = await request.json().catch(() => ({}));
    const exportOptions: PDFExportOptions = {
      format: body.format || 'A4',
      orientation: body.orientation || 'portrait',
      includeHeader: body.includeHeader !== false,
      includeFooter: body.includeFooter !== false,
      watermark: body.watermark,
      branding: body.branding || {},
    };

    // Get the document with permission check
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
          // Allow public documents to be exported by anyone
          { visibility: 'PUBLIC' },
        ],
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: 'Document not found or insufficient permissions' },
        { status: 403 }
      );
    }

    // Convert document data to RunOfShowContent format
    const runOfShowContent = {
      overview: document.overview as any,
      stakeholders: document.stakeholders as any,
      workflow: document.workflow as any,
      timeline: document.timeline as any,
      qualityCheckpoints: document.qualityCheckpoints as any,
    };

    // Add branding info if not provided
    if (!exportOptions.branding?.companyName) {
      exportOptions.branding = {
        ...exportOptions.branding,
        companyName: document.user.name || 'Organization',
      };
    }

    // Initialize PDF export service
    const pdfService = new PDFExportService();

    // Generate PDF
    const pdfResult = await pdfService.generateRunOfShowPDF(
      runOfShowContent,
      exportOptions
    );

    // Create export record in database
    await prisma.runOfShowExport.create({
      data: {
        documentId: params.id,
        format: 'PDF',
        metadata: {
          options: exportOptions,
          fileSize: pdfResult.size,
          exportedBy: session.user.id,
        },
      },
    });

    // Clean up
    await pdfService.cleanup();

    // Return PDF as response
    return new NextResponse(pdfResult.buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${pdfResult.filename}"`,
        'Content-Length': pdfResult.size.toString(),
      },
    });

  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: 'Failed to export document' },
      { status: 500 }
    );
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
