// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * @api GET /api/user/onboarding-status
 * @purpose Check if user has completed onboarding for routing and middleware decisions
 * @returns { success: boolean, onboardingCompleted: boolean, firstTimeUser: boolean }
 * @authentication Required - uses getAuthContext helper
 * @database User model query for onboarding flags
 * @performance Target <150ms response time, frequently called by middleware and client-side routing
 */
export async function GET(req: NextRequest) {
  try {
    // Check authentication
    const auth = await getAuthContext()
    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user onboarding status
    const user = await prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { 
        onboardingCompleted: true, 
        firstTimeUser: true 
      }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      onboardingCompleted: user.onboardingCompleted,
      firstTimeUser: user.firstTimeUser
    })

  } catch (error) {
    console.error('Onboarding status fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch onboarding status' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
