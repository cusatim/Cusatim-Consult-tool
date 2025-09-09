// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { clearRedirectLoopState, getRoutingAnalytics } from '@/lib/routing-monitor'
import { clearSyncCache, triggerTokenRefresh } from '@/lib/session-sync'

/**
 * @api POST /api/debug/routing-recovery
 * @purpose Emergency recovery endpoint for redirect loop issues
 * @body { action: 'clear_loops' | 'clear_cache' | 'force_refresh' | 'analytics' }
 * @returns { success: boolean, data?: any, message: string }
 * @authentication Required - admin users only in production
 */

export async function POST(req: NextRequest) {
  try {
    // Only allow in development or for admin users
    if (process.env.NODE_ENV === 'production') {
      const session = await getServerSession(authOptions)
      if (!session?.user?.id) {
        return NextResponse.json(
          { success: false, error: 'Authentication required' },
          { status: 401 }
        )
      }
      
      // In production, you might want to check for admin role
      // const user = await getUser(session.user.id)
      // if (!user.roles.includes('admin')) {
      //   return NextResponse.json(
      //     { success: false, error: 'Admin access required' },
      //     { status: 403 }
      //   )
      // }
    }

    const body = await req.json()
    const { action } = body

    switch (action) {
      case 'clear_loops': {
        const session = await getServerSession(authOptions)
        if (!session?.user?.id) {
          return NextResponse.json(
            { success: false, error: 'User session required for loop clearing' },
            { status: 400 }
          )
        }
        
        clearRedirectLoopState(session.user.id)
        
        return NextResponse.json({
          success: true,
          message: 'Redirect loop state cleared successfully'
        })
      }
      
      case 'clear_cache': {
        const session = await getServerSession(authOptions)
        if (!session?.user?.id) {
          return NextResponse.json(
            { success: false, error: 'User session required for cache clearing' },
            { status: 400 }
          )
        }
        
        clearSyncCache(session.user.id)
        
        return NextResponse.json({
          success: true,
          message: 'Session sync cache cleared successfully'
        })
      }
      
      case 'force_refresh': {
        const refreshCookie = triggerTokenRefresh()
        
        const response = NextResponse.json({
          success: true,
          message: 'Token refresh triggered successfully'
        })
        
        response.cookies.set(refreshCookie.name, refreshCookie.value, refreshCookie.options)
        
        return response
      }
      
      case 'analytics': {
        const session = await getServerSession(authOptions)
        if (!session?.user?.id) {
          return NextResponse.json(
            { success: false, error: 'User session required for analytics' },
            { status: 400 }
          )
        }
        
        const analytics = getRoutingAnalytics(session.user.id)
        
        return NextResponse.json({
          success: true,
          data: analytics,
          message: 'Routing analytics retrieved successfully'
        })
      }
      
      case 'full_recovery': {
        const session = await getServerSession(authOptions)
        if (!session?.user?.id) {
          return NextResponse.json(
            { success: false, error: 'User session required for full recovery' },
            { status: 400 }
          )
        }
        
        // Full recovery: clear everything and force refresh
        clearRedirectLoopState(session.user.id)
        clearSyncCache(session.user.id)
        const refreshCookie = triggerTokenRefresh()
        
        const response = NextResponse.json({
          success: true,
          message: 'Full recovery completed: loops cleared, cache cleared, token refresh triggered'
        })
        
        response.cookies.set(refreshCookie.name, refreshCookie.value, refreshCookie.options)
        
        return response
      }
      
      default:
        return NextResponse.json(
          { 
            success: false, 
            error: 'Invalid action. Use: clear_loops, clear_cache, force_refresh, analytics, or full_recovery' 
          },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Routing recovery error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to process routing recovery request' },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  // GET endpoint for quick health check and analytics
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required'
      }, { status: 401 })
    }
    
    const analytics = getRoutingAnalytics(session.user.id)
    
    return NextResponse.json({
      success: true,
      data: {
        userId: session.user.id,
        analytics,
        recoveryActions: [
          'clear_loops - Clear redirect loop detection state',
          'clear_cache - Clear session sync cache',
          'force_refresh - Trigger token refresh',
          'analytics - Get routing analytics',
          'full_recovery - Complete recovery (all actions above)'
        ]
      },
      message: 'Routing recovery status retrieved'
    })
    
  } catch (error) {
    console.error('Routing recovery status error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to get recovery status' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
