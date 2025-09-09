/**
 * Export feature TypeScript type definitions
 * Ensures type safety for export functionality
 */

export enum ExportFormat {
  PDF = 'PDF',
  MARKDOWN = 'MARKDOWN',
  JSON = 'JSON'
}

export interface ExportResponse {
  fileUrl: string
  filename: string
  format: ExportFormat
  expiresAt: string
}

export interface ExportOptions {
  format: ExportFormat
  includeMetadata?: boolean
  customFilename?: string
}

export interface ExportProgress {
  status: 'idle' | 'preparing' | 'generating' | 'uploading' | 'complete' | 'error'
  progress: number
  message: string
  error?: string
}

export interface ExportStats {
  totalExports: number
  exportsByFormat: Record<ExportFormat, number>
  averageFileSize: number
  totalBandwidth: number
}

// Re-export from ExportApi for consistency
export { ExportApi } from '../api/ExportApi'