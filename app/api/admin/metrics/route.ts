/**
 * Enterprise metrics endpoint
 * Provides usage analytics for administrators
 */

// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { MetricsCollector } from '../../../../lib/cleanup-service'
import { getAuthContext } from '../../../../lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const auth = await getAuthContext()
    
    if (!auth.isAuthenticated || !auth.user?.roles?.includes('admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(request.url)
    const userId = url.searchParams.get('userId')
    const days = parseInt(url.searchParams.get('days') || '30')
    const format = url.searchParams.get('format') || 'json'

    // Calculate time range
    const timeRange = {
      start: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
      end: new Date()
    }

    // Get statistics
    const stats = MetricsCollector.getStats(
      userId || undefined,
      timeRange
    )

    // Export format
    if (format === 'csv') {
      const csv = MetricsCollector.exportMetrics('csv')
      
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="metrics-${new Date().toISOString().split('T')[0]}.csv"`,
        },
      })
    }

    // JSON format (default)
    return NextResponse.json({
      stats,
      timeRange,
      generatedAt: new Date().toISOString(),
    })

  } catch (error) {
    console.error('❌ Metrics endpoint error:', error)
    
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

// Prevent caching for real-time metrics
export const dynamic = 'force-dynamic'