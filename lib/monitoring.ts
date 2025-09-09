// Performance Monitoring & Error Tracking
// Lightweight monitoring solution for MVP

interface PerformanceMetric {
  name: string
  value: number
  timestamp: Date
  userId?: string
  route?: string
  metadata?: Record<string, any>
}

interface ErrorEvent {
  message: string
  stack?: string
  route?: string
  userId?: string
  userAgent?: string
  timestamp: Date
  severity: 'low' | 'medium' | 'high' | 'critical'
  metadata?: Record<string, any>
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = []
  private errors: ErrorEvent[] = []
  private maxStoredItems = 1000 // Keep last 1000 items in memory

  // Track performance metrics
  public trackMetric(name: string, value: number, metadata?: Record<string, any>) {
    const metric: PerformanceMetric = {
      name,
      value,
      timestamp: new Date(),
      route: this.getCurrentRoute(),
      userId: this.getCurrentUserId(),
      metadata
    }

    this.metrics.push(metric)
    this.trimMetrics()

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Performance: ${name} = ${value}ms`, metadata || '')
    }

    // Send to analytics in production
    if (process.env.NODE_ENV === 'production') {
      this.sendToAnalytics('metric', metric)
    }
  }

  // Track errors with context
  public trackError(error: Error | string, severity: ErrorEvent['severity'] = 'medium', metadata?: Record<string, any>) {
    const errorEvent: ErrorEvent = {
      message: typeof error === 'string' ? error : error.message,
      stack: typeof error === 'object' ? error.stack : undefined,
      route: this.getCurrentRoute(),
      userId: this.getCurrentUserId(),
      userAgent: this.getUserAgent(),
      timestamp: new Date(),
      severity,
      metadata
    }

    this.errors.push(errorEvent)
    this.trimErrors()

    // Log to console
    const logLevel = severity === 'critical' ? 'error' : severity === 'high' ? 'warn' : 'log'
    console[logLevel](`🚨 Error [${severity}]:`, errorEvent.message, errorEvent.metadata || '')

    // Send to error tracking in production
    if (process.env.NODE_ENV === 'production') {
      this.sendToAnalytics('error', errorEvent)
    }
  }

  // Track page load performance
  public trackPageLoad(route: string) {
    if (typeof window !== 'undefined' && window.performance) {
      const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      
      if (navigation) {
        this.trackMetric('page_load_time', navigation.loadEventEnd - navigation.fetchStart, { route })
        this.trackMetric('dom_content_loaded', navigation.domContentLoadedEventEnd - navigation.fetchStart, { route })
        this.trackMetric('first_byte', navigation.responseStart - navigation.fetchStart, { route })
      }
    }
  }

  // Track API request performance
  public trackAPIRequest(endpoint: string, duration: number, status: number) {
    this.trackMetric('api_request_time', duration, { 
      endpoint, 
      status,
      success: status >= 200 && status < 300
    })
  }

  // Track user interactions
  public trackInteraction(action: string, element?: string, metadata?: Record<string, any>) {
    this.trackMetric('user_interaction', Date.now(), {
      action,
      element,
      ...metadata
    })
  }

  // Track GraphQL query performance
  public trackGraphQLQuery(operationName: string, duration: number, complexity?: number) {
    this.trackMetric('graphql_query_time', duration, {
      operation: operationName,
      complexity
    })
  }

  // Get recent metrics for debugging
  public getRecentMetrics(limit = 50): PerformanceMetric[] {
    return this.metrics.slice(-limit)
  }

  // Get recent errors for debugging
  public getRecentErrors(limit = 50): ErrorEvent[] {
    return this.errors.slice(-limit)
  }

  // Get performance summary
  public getPerformanceSummary(): {
    avgPageLoad: number
    avgAPIRequest: number
    errorRate: number
    totalMetrics: number
    totalErrors: number
  } {
    const pageLoadMetrics = this.metrics.filter(m => m.name === 'page_load_time')
    const apiMetrics = this.metrics.filter(m => m.name === 'api_request_time')
    
    return {
      avgPageLoad: this.average(pageLoadMetrics.map(m => m.value)),
      avgAPIRequest: this.average(apiMetrics.map(m => m.value)),
      errorRate: this.errors.length / Math.max(1, this.metrics.length),
      totalMetrics: this.metrics.length,
      totalErrors: this.errors.length
    }
  }

  // Health check status
  public getHealthStatus(): 'healthy' | 'warning' | 'critical' {
    const summary = this.getPerformanceSummary()
    const criticalErrors = this.errors.filter(e => e.severity === 'critical').length
    
    if (criticalErrors > 0 || summary.avgPageLoad > 5000) {
      return 'critical'
    }
    
    if (summary.errorRate > 0.1 || summary.avgPageLoad > 3000) {
      return 'warning'
    }
    
    return 'healthy'
  }

  // Private helper methods
  private getCurrentRoute(): string {
    if (typeof window !== 'undefined') {
      return window.location.pathname
    }
    return 'unknown'
  }

  private getCurrentUserId(): string | undefined {
    // This would integrate with your auth system
    // For now, returning undefined
    return undefined
  }

  private getUserAgent(): string {
    if (typeof window !== 'undefined') {
      return window.navigator.userAgent
    }
    return 'server'
  }

  private trimMetrics() {
    if (this.metrics.length > this.maxStoredItems) {
      this.metrics = this.metrics.slice(-this.maxStoredItems)
    }
  }

  private trimErrors() {
    if (this.errors.length > this.maxStoredItems) {
      this.errors = this.errors.slice(-this.maxStoredItems)
    }
  }

  private average(numbers: number[]): number {
    if (numbers.length === 0) return 0
    return numbers.reduce((sum, num) => sum + num, 0) / numbers.length
  }

  private async sendToAnalytics(type: 'metric' | 'error', data: PerformanceMetric | ErrorEvent) {
    // In production, this would send to your analytics service
    // For MVP, we're just storing locally and could send to a simple endpoint
    try {
      if (process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT) {
        await fetch(process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ type, data })
        })
      }
    } catch (error) {
      console.error('Failed to send analytics data:', error)
    }
  }
}

// Global monitor instance
export const monitor = new PerformanceMonitor()

// React hook for performance monitoring
export function usePerformanceMonitoring() {
  return {
    trackMetric: monitor.trackMetric.bind(monitor),
    trackError: monitor.trackError.bind(monitor),
    trackInteraction: monitor.trackInteraction.bind(monitor),
    getHealthStatus: monitor.getHealthStatus.bind(monitor)
  }
}

// Higher-order function for API route monitoring
export function withMonitoring<T extends (...args: any[]) => any>(
  handler: T,
  name: string
): T {
  return ((...args: any[]) => {
    const start = Date.now()
    
    try {
      const result = handler(...args)
      
      // Handle async functions
      if (result && typeof result.then === 'function') {
        return result
          .then((data: any) => {
            monitor.trackMetric(`${name}_duration`, Date.now() - start)
            return data
          })
          .catch((error: any) => {
            monitor.trackError(error, 'high', { handler: name })
            monitor.trackMetric(`${name}_duration`, Date.now() - start, { error: true })
            throw error
          })
      }
      
      // Handle sync functions
      monitor.trackMetric(`${name}_duration`, Date.now() - start)
      return result
    } catch (error) {
      monitor.trackError(error as Error, 'high', { handler: name })
      monitor.trackMetric(`${name}_duration`, Date.now() - start, { error: true })
      throw error
    }
  }) as T
}

// Error boundary integration
export function reportErrorBoundary(error: Error, errorInfo: { componentStack: string }) {
  monitor.trackError(error, 'high', {
    type: 'react_error_boundary',
    componentStack: errorInfo.componentStack
  })
}

// Unhandled error monitoring (client-side)
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    monitor.trackError(event.error || event.message, 'high', {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno
    })
  })

  window.addEventListener('unhandledrejection', (event) => {
    monitor.trackError(event.reason, 'critical', {
      type: 'unhandled_promise_rejection'
    })
  })
}

// Export types for use in other files
export type { PerformanceMetric, ErrorEvent }