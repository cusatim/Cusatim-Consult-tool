/**
 * PDF Export Service
 * Generates professional PDF documents from Run of Show data
 */

import puppeteer, { Browser, Page } from 'puppeteer';
import { RunOfShowContent } from '@/features/run-of-show/types';

export interface PDFExportOptions {
  format: 'A4' | 'Letter';
  orientation: 'portrait' | 'landscape';
  includeHeader: boolean;
  includeFooter: boolean;
  watermark?: string;
  branding?: {
    logo?: string;
    color?: string;
    companyName?: string;
  };
}

export interface PDFExportResult {
  buffer: Buffer;
  filename: string;
  size: number;
}

export class PDFExportService {
  private browser: Browser | null = null;

  /**
   * Initialize browser instance
   */
  private async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      });
    }
    return this.browser;
  }

  /**
   * Generate PDF from Run of Show content
   */
  async generateRunOfShowPDF(
    content: RunOfShowContent,
    options: PDFExportOptions = {
      format: 'A4',
      orientation: 'portrait',
      includeHeader: true,
      includeFooter: true,
    }
  ): Promise<PDFExportResult> {
    const browser = await this.getBrowser();
    const page = await browser.newPage();

    try {
      // Set viewport for consistent rendering
      await page.setViewport({ width: 1200, height: 800 });

      // Generate HTML content
      const htmlContent = this.generateHTMLTemplate(content, options);

      // Set content and wait for load
      await page.setContent(htmlContent, { 
        waitUntil: 'networkidle0',
        timeout: 30000
      });

      // Generate PDF
      const pdfBuffer = await page.pdf({
        format: options.format,
        printBackground: true,
        margin: {
          top: '1in',
          bottom: '1in',
          left: '0.75in',
          right: '0.75in',
        },
        displayHeaderFooter: options.includeHeader || options.includeFooter,
        headerTemplate: options.includeHeader ? this.generateHeaderTemplate(content, options) : '',
        footerTemplate: options.includeFooter ? this.generateFooterTemplate(content, options) : '',
      });

      // Generate filename
      const timestamp = new Date().toISOString().split('T')[0];
      const title = content.overview?.title || 'Run-of-Show';
      const sanitizedTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      const filename = `${sanitizedTitle}_${timestamp}.pdf`;

      return {
        buffer: Buffer.from(pdfBuffer),
        filename,
        size: pdfBuffer.byteLength,
      };

    } finally {
      await page.close();
    }
  }

  /**
   * Generate HTML template for PDF
   */
  private generateHTMLTemplate(content: RunOfShowContent, options: PDFExportOptions): string {
    const brandColor = options.branding?.color || '#059669';
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${content.overview?.title || 'Run of Show'}</title>
    <style>
        ${this.getStylesheet(brandColor)}
    </style>
</head>
<body>
    <div class="container">
        ${this.generateCoverPage(content, options)}
        ${this.generateOverviewSection(content)}
        ${this.generateStakeholdersSection(content)}
        ${this.generateWorkflowSection(content)}
        ${this.generateTimelineSection(content)}
        ${this.generateQualityCheckpointsSection(content)}
    </div>
</body>
</html>`;
  }

  /**
   * Generate CSS stylesheet
   */
  private getStylesheet(brandColor: string): string {
    return `
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #374151;
            background: white;
        }
        
        .container {
            max-width: 800px;
            margin: 0 auto;
            padding: 0 20px;
        }
        
        .cover-page {
            height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            text-align: center;
            page-break-after: always;
            background: linear-gradient(135deg, ${brandColor}15 0%, ${brandColor}08 100%);
        }
        
        .cover-title {
            font-size: 3rem;
            font-weight: 700;
            color: ${brandColor};
            margin-bottom: 1rem;
            line-height: 1.2;
        }
        
        .cover-subtitle {
            font-size: 1.25rem;
            color: #6B7280;
            margin-bottom: 2rem;
        }
        
        .cover-meta {
            display: flex;
            gap: 2rem;
            font-size: 0.9rem;
            color: #9CA3AF;
        }
        
        .section {
            margin: 2rem 0;
            page-break-inside: avoid;
        }
        
        .section-header {
            font-size: 1.5rem;
            font-weight: 600;
            color: ${brandColor};
            border-bottom: 2px solid ${brandColor}30;
            padding-bottom: 0.5rem;
            margin-bottom: 1.5rem;
        }
        
        .step-item {
            margin: 1rem 0;
            padding: 1rem;
            border-left: 3px solid ${brandColor};
            background: #F9FAFB;
            border-radius: 0 8px 8px 0;
        }
        
        .step-title {
            font-weight: 600;
            color: #111827;
            margin-bottom: 0.5rem;
        }
        
        .step-description {
            color: #6B7280;
            font-size: 0.9rem;
        }
        
        .stakeholder-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1rem;
        }
        
        .stakeholder-card {
            padding: 1rem;
            border: 1px solid #E5E7EB;
            border-radius: 8px;
            background: white;
        }
        
        .stakeholder-name {
            font-weight: 600;
            color: #111827;
        }
        
        .stakeholder-role {
            color: ${brandColor};
            font-size: 0.9rem;
        }
        
        .timeline-item {
            display: flex;
            align-items: flex-start;
            margin: 1rem 0;
        }
        
        .timeline-marker {
            width: 12px;
            height: 12px;
            background: ${brandColor};
            border-radius: 50%;
            margin-right: 1rem;
            margin-top: 0.3rem;
        }
        
        .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 4rem;
            color: ${brandColor}10;
            font-weight: bold;
            z-index: -1;
            pointer-events: none;
        }
        
        @page {
            margin: 1in 0.75in;
        }
        
        @media print {
            .page-break {
                page-break-before: always;
            }
        }
    `;
  }

  /**
   * Generate cover page
   */
  private generateCoverPage(content: RunOfShowContent, options: PDFExportOptions): string {
    const title = content.overview?.title || 'Run of Show';
    const description = content.overview?.description || 'Process Documentation';
    const date = new Date().toLocaleDateString();
    const company = options.branding?.companyName || 'Organization';

    return `
        <div class="cover-page">
            ${options.watermark ? `<div class="watermark">${options.watermark}</div>` : ''}
            <h1 class="cover-title">${title}</h1>
            <p class="cover-subtitle">${description}</p>
            <div class="cover-meta">
                <span>Generated: ${date}</span>
                <span>Company: ${company}</span>
                <span>Pages: Multi-page Document</span>
            </div>
        </div>
    `;
  }

  /**
   * Generate overview section
   */
  private generateOverviewSection(content: RunOfShowContent): string {
    if (!content.overview) return '';

    return `
        <div class="section">
            <h2 class="section-header">Overview</h2>
            <div class="step-item">
                <div class="step-title">Objective</div>
                <div class="step-description">${content.overview.objective || 'Not specified'}</div>
            </div>
            <div class="step-item">
                <div class="step-title">Description</div>
                <div class="step-description">${content.overview.description || 'Not provided'}</div>
            </div>
            ${content.overview.estimatedDuration ? `
                <div class="step-item">
                    <div class="step-title">Estimated Duration</div>
                    <div class="step-description">${content.overview.estimatedDuration} minutes</div>
                </div>
            ` : ''}
        </div>
    `;
  }

  /**
   * Generate stakeholders section
   */
  private generateStakeholdersSection(content: RunOfShowContent): string {
    if (!content.stakeholders?.length) return '';

    const stakeholderCards = content.stakeholders
      .map(stakeholder => `
        <div class="stakeholder-card">
            <div class="stakeholder-name">${stakeholder.name}</div>
            <div class="stakeholder-role">${stakeholder.role}</div>
            ${stakeholder.department ? `<div style="font-size: 0.8rem; color: #9CA3AF; margin-top: 0.5rem;">${stakeholder.department}</div>` : ''}
        </div>
      `)
      .join('');

    return `
        <div class="section page-break">
            <h2 class="section-header">Stakeholders</h2>
            <div class="stakeholder-grid">
                ${stakeholderCards}
            </div>
        </div>
    `;
  }

  /**
   * Generate workflow section
   */
  private generateWorkflowSection(content: RunOfShowContent): string {
    if (!content.workflow?.steps?.length) return '';

    const stepItems = content.workflow.steps
      .map((step, index) => `
        <div class="step-item">
            <div class="step-title">${index + 1}. ${step.title}</div>
            <div class="step-description">${step.description || ''}</div>
            ${step.assignedStakeholder ? `
                <div style="font-size: 0.8rem; color: #059669; margin-top: 0.5rem;">
                    Assigned to: ${step.assignedStakeholder}
                </div>
            ` : ''}
            ${step.estimatedDuration ? `
                <div style="font-size: 0.8rem; color: #6B7280; margin-top: 0.25rem;">
                    Duration: ${step.estimatedDuration} minutes
                </div>
            ` : ''}
        </div>
      `)
      .join('');

    return `
        <div class="section page-break">
            <h2 class="section-header">Process Steps</h2>
            ${stepItems}
        </div>
    `;
  }

  /**
   * Generate timeline section
   */
  private generateTimelineSection(content: RunOfShowContent): string {
    if (!content.timeline) return '';

    return `
        <div class="section page-break">
            <h2 class="section-header">Timeline</h2>
            <div class="step-item">
                <div class="step-title">Total Duration</div>
                <div class="step-description">${content.timeline.totalDuration || 0} minutes</div>
            </div>
        </div>
    `;
  }

  /**
   * Generate quality checkpoints section
   */
  private generateQualityCheckpointsSection(content: RunOfShowContent): string {
    if (!content.qualityCheckpoints?.length) return '';

    const checkpoints = content.qualityCheckpoints
      .map(checkpoint => `
        <div class="step-item">
            <div class="step-title">${checkpoint.title}</div>
            <div class="step-description">${checkpoint.description || ''}</div>
        </div>
      `)
      .join('');

    return `
        <div class="section page-break">
            <h2 class="section-header">Quality Checkpoints</h2>
            ${checkpoints}
        </div>
    `;
  }

  /**
   * Generate header template
   */
  private generateHeaderTemplate(content: RunOfShowContent, options: PDFExportOptions): string {
    return `
        <div style="font-size: 10px; color: #6B7280; padding: 0 20px; width: 100%;">
            <div style="float: left;">${content.overview?.title || 'Run of Show'}</div>
            <div style="float: right;">${new Date().toLocaleDateString()}</div>
        </div>
    `;
  }

  /**
   * Generate footer template
   */
  private generateFooterTemplate(content: RunOfShowContent, options: PDFExportOptions): string {
    return `
        <div style="font-size: 10px; color: #6B7280; padding: 0 20px; width: 100%; text-align: center;">
            <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
    `;
  }

  /**
   * Close browser instance
   */
  async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}