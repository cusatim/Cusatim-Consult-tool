/**
 * Document Export Service
 * Handles generation and export of documents to various formats
 */

import { Document, Workstream } from '@prisma/client';
import { r2Client } from '../../../lib/cloudflare-r2';
import { CleanupService, MetricsCollector } from '../../../lib/cleanup-service';
import jsPDF from 'jspdf';

export enum ExportFormat {
  PDF = 'PDF',
  MARKDOWN = 'MARKDOWN', 
  JSON = 'JSON'
}

interface ExportResponse {
  fileUrl: string;
  filename: string;
  format: ExportFormat;
  expiresAt: Date;
}

export class ExportApi {
  /**
   * Export a document to the specified format
   */
  static async exportDocument(
    document: Document, 
    format: ExportFormat, 
    userId: string
  ): Promise<ExportResponse> {
    const timestamp = new Date().toISOString().split('T')[0];
    const sanitizedTitle = document.title.replace(/[^a-zA-Z0-9-_]/g, '-');
    const filename = `${sanitizedTitle}-${timestamp}.${format.toLowerCase()}`;

    let buffer: Buffer;
    let contentType: string;

    switch (format) {
      case ExportFormat.PDF:
        buffer = await this.generatePDF(document);
        contentType = 'application/pdf';
        break;
      
      case ExportFormat.MARKDOWN:
        buffer = Buffer.from(this.generateMarkdown(document), 'utf-8');
        contentType = 'text/markdown';
        break;
      
      case ExportFormat.JSON:
        buffer = Buffer.from(JSON.stringify(document, null, 2), 'utf-8');
        contentType = 'application/json';
        break;
      
      
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    // Upload to R2 with user context
    const fileKey = r2Client.generateFileKey(filename, `exports/${userId}`);
    const fileUrl = await r2Client.uploadFile(fileKey, buffer, contentType, {
      documentId: document.id,
      documentTitle: document.title,
      exportFormat: format,
      exportedAt: new Date().toISOString(),
      userId: userId,
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Schedule cleanup
    CleanupService.scheduleCleanup(fileKey, expiresAt, 'export');

    // Record metrics with real user ID
    MetricsCollector.record({
      userId: userId,
      action: 'EXPORT_DOCUMENT',
      resource: 'document',
      timestamp: new Date(),
      metadata: {
        documentId: document.id,
        format,
        fileSize: buffer.length,
        filename
      }
    });

    return {
      fileUrl,
      filename,
      format,
      expiresAt,
    };
  }

  /**
   * Export a workstream to the specified format
   */
  static async exportWorkstream(
    workstream: Workstream, 
    format: ExportFormat, 
    userId: string
  ): Promise<ExportResponse> {
    const timestamp = new Date().toISOString().split('T')[0];
    const sanitizedTitle = workstream.title.replace(/[^a-zA-Z0-9-_]/g, '-');
    const filename = `workstream-${sanitizedTitle}-${timestamp}.${format.toLowerCase()}`;

    let buffer: Buffer;
    let contentType: string;

    switch (format) {
      case ExportFormat.PDF:
        buffer = await this.generateWorkstreamPDF(workstream);
        contentType = 'application/pdf';
        break;
      
      case ExportFormat.MARKDOWN:
        buffer = Buffer.from(this.generateWorkstreamMarkdown(workstream), 'utf-8');
        contentType = 'text/markdown';
        break;
      
      case ExportFormat.JSON:
        buffer = Buffer.from(JSON.stringify(workstream, null, 2), 'utf-8');
        contentType = 'application/json';
        break;
      
      
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }

    // Upload to R2 with user context
    const fileKey = r2Client.generateFileKey(filename, `exports/${userId}`);
    const fileUrl = await r2Client.uploadFile(fileKey, buffer, contentType, {
      workstreamId: workstream.id,
      workstreamTitle: workstream.title,
      exportFormat: format,
      exportedAt: new Date().toISOString(),
      userId: userId,
    });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Schedule cleanup
    CleanupService.scheduleCleanup(fileKey, expiresAt, 'export');

    // Record metrics with real user ID
    MetricsCollector.record({
      userId: userId,
      action: 'EXPORT_WORKSTREAM',
      resource: 'workstream',
      timestamp: new Date(),
      metadata: {
        workstreamId: workstream.id,
        format,
        fileSize: buffer.length,
        filename
      }
    });

    return {
      fileUrl,
      filename,
      format,
      expiresAt
    };
  }

  /**
   * Generate PDF for document
   */
  private static async generatePDF(document: Document): Promise<Buffer> {
    const pdf = new jsPDF();
    
    // Add title
    pdf.setFontSize(20);
    pdf.text(document.title, 20, 30);
    
    // Add metadata
    pdf.setFontSize(12);
    pdf.text(`Type: ${document.type}`, 20, 50);
    pdf.text(`Status: ${document.status}`, 20, 60);
    pdf.text(`Progress: ${document.progress}%`, 20, 70);
    pdf.text(`Created: ${new Date(document.createdAt).toLocaleDateString()}`, 20, 80);
    pdf.text(`Updated: ${new Date(document.updatedAt).toLocaleDateString()}`, 20, 90);

    // Add content
    if (document.content) {
      pdf.setFontSize(11);
      let yPosition = 110;
      const content = this.extractTextFromContent(document.content);
      const lines = pdf.splitTextToSize(content, 170);
      
      for (const line of lines) {
        if (yPosition > 280) {
          pdf.addPage();
          yPosition = 20;
        }
        pdf.text(line, 20, yPosition);
        yPosition += 7;
      }
    }

    return Buffer.from(pdf.output('arraybuffer'));
  }

  /**
   * Generate PDF for workstream
   */
  private static async generateWorkstreamPDF(workstream: Workstream): Promise<Buffer> {
    const pdf = new jsPDF();
    
    // Add title
    pdf.setFontSize(20);
    pdf.text(`Workstream: ${workstream.title}`, 20, 30);
    
    // Add metadata
    pdf.setFontSize(12);
    pdf.text(`Status: ${workstream.status}`, 20, 50);
    pdf.text(`Progress: ${workstream.progress}%`, 20, 60);
    pdf.text(`Created: ${new Date(workstream.createdAt).toLocaleDateString()}`, 20, 70);
    pdf.text(`Updated: ${new Date(workstream.updatedAt).toLocaleDateString()}`, 20, 80);

    // Add description
    if (workstream.description) {
      pdf.setFontSize(14);
      pdf.text('Description:', 20, 100);
      pdf.setFontSize(11);
      const descLines = pdf.splitTextToSize(workstream.description, 170);
      let yPosition = 110;
      for (const line of descLines) {
        if (yPosition > 280) {
          pdf.addPage();
          yPosition = 20;
        }
        pdf.text(line, 20, yPosition);
        yPosition += 7;
      }
    }

    return Buffer.from(pdf.output('arraybuffer'));
  }

  /**
   * Generate Markdown for document
   */
  private static generateMarkdown(document: Document): string {
    let markdown = `# ${document.title}\n\n`;
    
    markdown += `**Type:** ${document.type}\n`;
    markdown += `**Status:** ${document.status}\n`;
    markdown += `**Progress:** ${document.progress}%\n`;
    markdown += `**Created:** ${new Date(document.createdAt).toLocaleDateString()}\n`;
    markdown += `**Updated:** ${new Date(document.updatedAt).toLocaleDateString()}\n\n`;

    if (document.tags && document.tags.length > 0) {
      markdown += `**Tags:** ${document.tags.join(', ')}\n\n`;
    }

    if (document.content) {
      markdown += '## Content\n\n';
      markdown += this.extractTextFromContent(document.content);
    }

    return markdown;
  }

  /**
   * Generate Markdown for workstream
   */
  private static generateWorkstreamMarkdown(workstream: Workstream): string {
    let markdown = `# Workstream: ${workstream.title}\n\n`;
    
    markdown += `**Status:** ${workstream.status}\n`;
    markdown += `**Progress:** ${workstream.progress}%\n`;
    markdown += `**Created:** ${new Date(workstream.createdAt).toLocaleDateString()}\n`;
    markdown += `**Updated:** ${new Date(workstream.updatedAt).toLocaleDateString()}\n\n`;

    if (workstream.tags && workstream.tags.length > 0) {
      markdown += `**Tags:** ${workstream.tags.join(', ')}\n\n`;
    }

    if (workstream.description) {
      markdown += '## Description\n\n';
      markdown += workstream.description + '\n\n';
    }

    return markdown;
  }

  /**
   * Extract text content from document content JSON
   */
  private static extractTextFromContent(content: any): string {
    if (typeof content === 'string') {
      return content;
    }
    
    if (content && typeof content === 'object') {
      if (content.text) {
        return content.text;
      }
      
      if (content.content) {
        return this.extractTextFromContent(content.content);
      }
      
      // If it's an array, join all text content
      if (Array.isArray(content)) {
        return content.map(item => this.extractTextFromContent(item)).join('\n');
      }
    }
    
    return JSON.stringify(content, null, 2);
  }
}