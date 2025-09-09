// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * @api POST /api/debug/reset-onboarding
 * @purpose Reset user's onboarding status for testing purposes
 * @dev-only This endpoint should only be used during development
 */
export async function POST(req: NextRequest) {
  // Only allow in development
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { success: false, error: 'Not available in production' },
      { status: 403 }
    )
  }

  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Reset onboarding status and clear profile
    await prisma.$transaction(async (tx) => {
      // Reset user onboarding status
      await tx.user.update({
        where: { id: session.user.id },
        data: { 
          onboardingCompleted: false,
          firstTimeUser: true 
        }
      })

      // Delete existing profile to test fresh onboarding
      await tx.userProfile.deleteMany({
        where: { userId: session.user.id }
      })
    })

    console.log('Onboarding reset for user:', session.user.id)

    return NextResponse.json({
      success: true,
      message: 'Onboarding status reset successfully'
    })

  } catch (error) {
    console.error('Error resetting onboarding:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to reset onboarding' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
