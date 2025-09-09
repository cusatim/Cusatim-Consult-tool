/**
 * Routing Monitor Service
 * Detects and recovers from redirect loops and routing conflicts
 * Provides monitoring and alerting for authentication routing issues
 */

interface RoutingEvent {
  userId: string
  fromPath: string
  toPath: string
  reason: 'auth_redirect' | 'onboarding_redirect' | 'middleware_redirect' | 'client_redirect'
  tokenData?: {
    onboardingCompleted: boolean
    firstTimeUser: boolean
    lastSyncTime?: number
  }
  timestamp: number
}

interface LoopDetection {
  userId: string
  path: string
  count: number
  firstSeen: number
  lastSeen: number
}

// In-memory stores (use Redis in production for distributed systems)
const routingHistory = new Map<string, RoutingEvent[]>()
const loopDetection = new Map<string, LoopDetection>()

// Cleanup old data every 5 minutes
const HISTORY_TTL = 5 * 60 * 1000 // 5 minutes
const MAX_REDIRECTS_PER_MINUTE = 10
const LOOP_DETECTION_WINDOW = 60 * 1000 // 1 minute

let cleanupInterval: NodeJS.Timeout | null = null
if (typeof global !== 'undefined' && !global.routingMonitorCleanup) {
  global.routingMonitorCleanup = setInterval(() => {
    const now = Date.now()
    const cutoff = now - HISTORY_TTL
    
    // Cleanup routing history
    for (const [userId, events] of routingHistory.entries()) {
      const recentEvents = events.filter(event => event.timestamp > cutoff)
      if (recentEvents.length === 0) {
        routingHistory.delete(userId)
      } else {
        routingHistory.set(userId, recentEvents)
      }
    }
    
    // Cleanup loop detection
    for (const [key, detection] of loopDetection.entries()) {
      if (now - detection.lastSeen > LOOP_DETECTION_WINDOW) {
        loopDetection.delete(key)
      }
    }
  }, 60 * 1000) // Cleanup every minute
}

/**
 * Record a routing event for monitoring
 */
export function recordRouting(event: Omit<RoutingEvent, 'timestamp'>) {
  const fullEvent: RoutingEvent = {
    ...event,
    timestamp: Date.now()
  }
  
  const userHistory = routingHistory.get(event.userId) || []
  userHistory.push(fullEvent)
  
  // Keep only recent events
  const recentEvents = userHistory.filter(
    e => fullEvent.timestamp - e.timestamp < HISTORY_TTL
  )
  
  routingHistory.set(event.userId, recentEvents)
  
  // Check for redirect loops
  const loopKey = `${event.userId}:${event.fromPath}:${event.toPath}`
  const existingLoop = loopDetection.get(loopKey)
  
  if (existingLoop) {
    existingLoop.count++
    existingLoop.lastSeen = fullEvent.timestamp
  } else {
    loopDetection.set(loopKey, {
      userId: event.userId,
      path: `${event.fromPath} → ${event.toPath}`,
      count: 1,
      firstSeen: fullEvent.timestamp,
      lastSeen: fullEvent.timestamp
    })
  }
  
  // Alert on potential redirect loop
  const loopInfo = loopDetection.get(loopKey)!
  if (loopInfo.count >= 3 && 
      loopInfo.lastSeen - loopInfo.firstSeen < LOOP_DETECTION_WINDOW) {
    
    console.error('🔄 REDIRECT LOOP DETECTED', {
      userId: event.userId,
      path: loopInfo.path,
      count: loopInfo.count,
      duration: loopInfo.lastSeen - loopInfo.firstSeen,
      tokenData: event.tokenData
    })
    
    // Clear the loop detection to prevent spam
    loopDetection.delete(loopKey)
    
    // Could send alert to monitoring service here
    alertRedirectLoop(event.userId, loopInfo)
  }
  
  // Check for excessive redirects
  const recentRedirects = recentEvents.filter(
    e => fullEvent.timestamp - e.timestamp < 60 * 1000 // Last minute
  )
  
  if (recentRedirects.length > MAX_REDIRECTS_PER_MINUTE) {
    console.warn('⚠️ EXCESSIVE REDIRECTS DETECTED', {
      userId: event.userId,
      count: recentRedirects.length,
      events: recentRedirects.map(e => `${e.fromPath} → ${e.toPath}`)
    })
  }
}

/**
 * Get routing analytics for a user
 */
export function getRoutingAnalytics(userId: string) {
  const events = routingHistory.get(userId) || []
  const now = Date.now()
  
  const last5Minutes = events.filter(e => now - e.timestamp < 5 * 60 * 1000)
  const lastMinute = events.filter(e => now - e.timestamp < 60 * 1000)
  
  const pathCounts = new Map<string, number>()
  last5Minutes.forEach(event => {
    const path = `${event.fromPath} → ${event.toPath}`
    pathCounts.set(path, (pathCounts.get(path) || 0) + 1)
  })
  
  return {
    totalEvents: events.length,
    last5Minutes: last5Minutes.length,
    lastMinute: lastMinute.length,
    commonPaths: Array.from(pathCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5),
    recentEvents: last5Minutes
      .slice(-10) // Last 10 events
      .map(e => ({
        from: e.fromPath,
        to: e.toPath,
        reason: e.reason,
        timestamp: new Date(e.timestamp).toISOString()
      }))
  }
}

/**
 * Alert function for redirect loops
 */
async function alertRedirectLoop(userId: string, loopInfo: LoopDetection) {
  // In production, you might want to:
  // 1. Send alert to monitoring service (e.g., Sentry, DataDog)
  // 2. Log to audit system
  // 3. Notify administrators
  
  console.error(`
🚨 CRITICAL: Redirect loop detected
User ID: ${userId}
Path: ${loopInfo.path}
Occurrences: ${loopInfo.count}
Duration: ${loopInfo.lastSeen - loopInfo.firstSeen}ms

This may indicate:
- JWT token out of sync with database
- Middleware logic conflicts
- Race conditions in session updates

Recommended actions:
- Check database consistency for user ${userId}
- Review recent token refresh logs
- Verify middleware routing logic
  `)
  
  // Could integrate with monitoring services here:
  // await sendToSentry({ userId, loopInfo })
  // await logToAuditSystem({ userId, type: 'redirect_loop', data: loopInfo })
}

/**
 * Middleware helper to record routing events
 */
export function recordMiddlewareRouting(
  userId: string,
  fromPath: string,
  toPath: string,
  tokenData?: any
) {
  if (userId && fromPath !== toPath) {
    recordRouting({
      userId,
      fromPath,
      toPath,
      reason: 'middleware_redirect',
      tokenData: tokenData ? {
        onboardingCompleted: tokenData.onboardingCompleted,
        firstTimeUser: tokenData.firstTimeUser,
        lastSyncTime: tokenData.lastSyncTime
      } : undefined
    })
  }
}

/**
 * Check if user is in a redirect loop state
 */
export function isInRedirectLoop(userId: string, fromPath: string, toPath: string): boolean {
  const loopKey = `${userId}:${fromPath}:${toPath}`
  const loopInfo = loopDetection.get(loopKey)
  
  return Boolean(loopInfo && loopInfo.count >= 2 && 
    Date.now() - loopInfo.firstSeen < LOOP_DETECTION_WINDOW)
}

/**
 * Force clear redirect loop state (emergency recovery)
 */
export function clearRedirectLoopState(userId: string) {
  // Clear all loop detection entries for this user
  for (const [key, detection] of loopDetection.entries()) {
    if (detection.userId === userId) {
      loopDetection.delete(key)
    }
  }
  
  console.log(`🔧 Cleared redirect loop state for user ${userId}`)
}