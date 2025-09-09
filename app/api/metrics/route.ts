// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { monitor } from '@/lib/monitoring'
import { getAuthContext } from '@/lib/auth'

// Detailed metrics endpoint for admin monitoring
export async function GET(request: Request) {
  try {
    // Check authentication and admin permissions
    const authContext = await getAuthContext()
    
    if (!authContext.isAuthenticated) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // For MVP, allow all authenticated users to view metrics
    // In production, you'd want to check for admin role
    // if (!authContext.user?.roles?.includes('admin')) {
    //   return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    // }

    const metrics = {
      timestamp: new Date().toISOString(),
      performance: monitor.getPerformanceSummary(),
      database: await getDatabaseMetrics(),
      application: await getApplicationMetrics(),
      system: getSystemMetrics(),
      errors: monitor.getRecentErrors(10), // Last 10 errors
    }

    return NextResponse.json(metrics)

  } catch (error) {
    monitor.trackError(error as Error, 'high', { 
      endpoint: '/api/metrics',
      type: 'metrics_fetch_failure' 
    })

    return NextResponse.json(
      { error: 'Failed to fetch metrics' },
      { status: 500 }
    )
  }
}

async function getDatabaseMetrics() {
  try {
    const [
      userCount,
      documentCount,
      workstreamCount,
      organizationCount,
      sessionCount
    ] = await Promise.all([
      prisma.user.count(),
      prisma.document.count(),
      prisma.workstream.count(),
      prisma.organization.count(),
      prisma.session.count()
    ])

    // Recent activity (last 24 hours)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const [
      recentUsers,
      recentDocuments,
      recentWorkstreams
    ] = await Promise.all([
      prisma.user.count({ where: { createdAt: { gte: yesterday } } }),
      prisma.document.count({ where: { createdAt: { gte: yesterday } } }),
      prisma.workstream.count({ where: { createdAt: { gte: yesterday } } })
    ])

    return {
      totals: {
        users: userCount,
        documents: documentCount,
        workstreams: workstreamCount,
        organizations: organizationCount,
        activeSessions: sessionCount
      },
      recent24h: {
        newUsers: recentUsers,
        newDocuments: recentDocuments,
        newWorkstreams: recentWorkstreams
      }
    }
  } catch (error) {
    monitor.trackError(error as Error, 'medium', { 
      type: 'database_metrics_error' 
    })
    return { error: 'Failed to fetch database metrics' }
  }
}

async function getApplicationMetrics() {
  try {
    // Document type distribution
    const documentTypes = await prisma.document.groupBy({
      by: ['type'],
      _count: { type: true }
    })

    // Document status distribution
    const documentStatuses = await prisma.document.groupBy({
      by: ['status'],
      _count: { status: true }
    })

    // Public documents
    const publicDocuments = await prisma.document.count({
      where: { isPublic: true }
    })

    return {
      documents: {
        byType: documentTypes.reduce((acc, item) => {
          acc[item.type] = item._count.type
          return acc
        }, {} as Record<string, number>),
        byStatus: documentStatuses.reduce((acc, item) => {
          acc[item.status] = item._count.status
          return acc
        }, {} as Record<string, number>),
        publicCount: publicDocuments
      }
    }
  } catch (error) {
    monitor.trackError(error as Error, 'medium', { 
      type: 'application_metrics_error' 
    })
    return { error: 'Failed to fetch application metrics' }
  }
}

function getSystemMetrics() {
  try {
    const memoryUsage = process.memoryUsage()
    
    return {
      memory: {
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
        external: Math.round(memoryUsage.external / 1024 / 1024), // MB
        rss: Math.round(memoryUsage.rss / 1024 / 1024), // MB
        usage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100) // %
      },
      uptime: {
        seconds: Math.round(process.uptime()),
        formatted: formatUptime(process.uptime())
      },
      environment: process.env.NODE_ENV,
      nodeVersion: process.version,
      platform: process.platform
    }
  } catch (error) {
    monitor.trackError(error as Error, 'low', { 
      type: 'system_metrics_error' 
    })
    return { error: 'Failed to fetch system metrics' }
  }
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  
  return `${days}d ${hours}h ${minutes}m ${secs}s`
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
