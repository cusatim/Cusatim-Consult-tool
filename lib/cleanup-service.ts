/**
 * Enterprise file cleanup service
 * Manages R2 storage cleanup for expired exports
 */

import { r2Client } from './cloudflare-r2'

interface CleanupJob {
  id: string
  type: 'export' | 'upload'
  scheduledFor: Date
  completed: boolean
}

export class CleanupService {
  private static jobs: Map<string, CleanupJob> = new Map()

  /**
   * Schedule a file for cleanup after expiration
   */
  static scheduleCleanup(fileKey: string, expirationDate: Date, type: 'export' | 'upload' = 'export'): void {
    const job: CleanupJob = {
      id: fileKey,
      type,
      scheduledFor: expirationDate,
      completed: false
    }

    this.jobs.set(fileKey, job)

    // In production, this would be handled by a job queue (e.g., Vercel Cron, AWS Lambda)
    if (process.env.NODE_ENV === 'development') {
      console.log(`🗑️  Scheduled cleanup for ${fileKey} at ${expirationDate}`)
    }
  }

  /**
   * Process all pending cleanup jobs
   * Should be called by cron job or scheduled function
   */
  static async processPendingCleanups(): Promise<{ processed: number; errors: number }> {
    const now = new Date()
    let processed = 0
    let errors = 0

    for (const [fileKey, job] of this.jobs.entries()) {
      if (!job.completed && job.scheduledFor <= now) {
        try {
          await r2Client.deleteFile(fileKey)
          job.completed = true
          processed++
          
          if (process.env.NODE_ENV === 'development') {
            console.log(`🗑️  Cleaned up expired file: ${fileKey}`)
          }
        } catch (error) {
          errors++
          console.error(`❌ Failed to cleanup file ${fileKey}:`, error)
        }
      }
    }

    // Remove completed jobs from memory
    for (const [fileKey, job] of this.jobs.entries()) {
      if (job.completed) {
        this.jobs.delete(fileKey)
      }
    }

    return { processed, errors }
  }

  /**
   * Get cleanup statistics
   */
  static getStats(): {
    pending: number
    scheduled: CleanupJob[]
  } {
    const pending = Array.from(this.jobs.values()).filter(job => !job.completed)
    
    return {
      pending: pending.length,
      scheduled: pending.sort((a, b) => a.scheduledFor.getTime() - b.scheduledFor.getTime())
    }
  }

  /**
   * Force cleanup of specific file (for immediate cleanup)
   */
  static async forceCleanup(fileKey: string): Promise<boolean> {
    try {
      await r2Client.deleteFile(fileKey)
      
      // Mark as completed if scheduled
      const job = this.jobs.get(fileKey)
      if (job) {
        job.completed = true
      }
      
      return true
    } catch (error) {
      console.error(`❌ Failed to force cleanup file ${fileKey}:`, error)
      return false
    }
  }
}

/**
 * Enterprise metrics collection
 * Track usage for billing, analytics, and scaling decisions
 */
export interface UsageMetrics {
  userId: string
  action: string
  resource: string
  timestamp: Date
  metadata?: Record<string, any>
}

export class MetricsCollector {
  private static metrics: UsageMetrics[] = []

  /**
   * Record a usage event
   */
  static record(metric: UsageMetrics): void {
    this.metrics.push(metric)
    
    // In production, send to analytics service (e.g., Vercel Analytics, Mixpanel)
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Metric:`, metric)
    }

    // Keep only last 1000 metrics in memory for development
    if (this.metrics.length > 1000) {
      this.metrics.shift()
    }
  }

  /**
   * Get usage statistics
   */
  static getStats(userId?: string, timeRange?: { start: Date; end: Date }): {
    totalEvents: number
    eventsByType: Record<string, number>
    userActivity: Record<string, number>
  } {
    let filteredMetrics = this.metrics

    if (userId) {
      filteredMetrics = filteredMetrics.filter(m => m.userId === userId)
    }

    if (timeRange) {
      filteredMetrics = filteredMetrics.filter(
        m => m.timestamp >= timeRange.start && m.timestamp <= timeRange.end
      )
    }

    const eventsByType: Record<string, number> = {}
    const userActivity: Record<string, number> = {}

    for (const metric of filteredMetrics) {
      // Count by action type
      eventsByType[metric.action] = (eventsByType[metric.action] || 0) + 1
      
      // Count by user
      userActivity[metric.userId] = (userActivity[metric.userId] || 0) + 1
    }

    return {
      totalEvents: filteredMetrics.length,
      eventsByType,
      userActivity
    }
  }

  /**
   * Export metrics for external analytics
   */
  static exportMetrics(format: 'json' | 'csv' = 'json'): string {
    if (format === 'json') {
      return JSON.stringify(this.metrics, null, 2)
    }
    
    // CSV format
    const headers = ['userId', 'action', 'resource', 'timestamp', 'metadata']
    const rows = this.metrics.map(m => [
      m.userId,
      m.action,
      m.resource,
      m.timestamp.toISOString(),
      JSON.stringify(m.metadata || {})
    ])
    
    return [headers, ...rows].map(row => row.join(',')).join('\n')
  }
}