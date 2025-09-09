import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { monitor } from '@/lib/monitoring'

// Health check endpoint for monitoring and uptime
export async function GET() {
  const startTime = Date.now()
  const healthStatus = {
    status: 'healthy' as 'healthy' | 'warning' | 'critical',
    timestamp: new Date().toISOString(),
    version: process.env.BUILD_TIME || 'development',
    checks: {
      database: { status: 'unknown' as 'healthy' | 'unhealthy', latency: 0 },
      memory: { status: 'healthy' as 'healthy' | 'warning' | 'critical', usage: 0 },
      performance: { status: 'healthy' as 'healthy' | 'warning' | 'critical' }
    },
    uptime: process.uptime(),
    responseTime: 0
  }

  try {
    // Database health check
    const dbStart = Date.now()
    await prisma.$queryRaw`SELECT 1`
    const dbLatency = Date.now() - dbStart
    
    healthStatus.checks.database = {
      status: dbLatency < 500 ? 'healthy' : 'unhealthy',
      latency: dbLatency
    }

    // Memory usage check
    const memoryUsage = process.memoryUsage()
    const memoryUsagePercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100
    
    healthStatus.checks.memory = {
      status: memoryUsagePercent > 90 ? 'critical' : memoryUsagePercent > 70 ? 'warning' : 'healthy',
      usage: Math.round(memoryUsagePercent)
    }

    // Performance monitoring check
    healthStatus.checks.performance = {
      status: monitor.getHealthStatus()
    }

    // Overall status determination
    if (
      healthStatus.checks.database.status === 'unhealthy' ||
      healthStatus.checks.memory.status === 'critical' ||
      healthStatus.checks.performance.status === 'critical'
    ) {
      healthStatus.status = 'critical'
    } else if (
      healthStatus.checks.memory.status === 'warning' ||
      healthStatus.checks.performance.status === 'warning'
    ) {
      healthStatus.status = 'warning'
    }

    healthStatus.responseTime = Date.now() - startTime

    // Track health check performance
    monitor.trackMetric('health_check_duration', healthStatus.responseTime)

    // Return appropriate HTTP status
    const httpStatus = healthStatus.status === 'critical' ? 503 : 
                     healthStatus.status === 'warning' ? 200 : 200

    return NextResponse.json(healthStatus, { status: httpStatus })

  } catch (error) {
    // Log error to monitoring
    monitor.trackError(error as Error, 'critical', { 
      endpoint: '/api/health',
      type: 'health_check_failure' 
    })

    const errorResponse = {
      status: 'critical',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
      checks: healthStatus.checks,
      uptime: process.uptime(),
      responseTime: Date.now() - startTime
    }

    return NextResponse.json(errorResponse, { status: 503 })
  }
}