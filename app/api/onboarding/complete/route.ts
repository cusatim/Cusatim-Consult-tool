// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

/**
 * @api POST /api/onboarding/complete
 * @purpose Complete user onboarding by saving profile data and marking onboarding as finished
 * @body { industry: string, role: string, organizationSize: 'startup'|'smb'|'enterprise', techComfortLevel: number }
 * @returns { success: boolean, data: UserProfile, message: string }
 * @authentication Required - uses NextAuth server session
 * @database Creates UserProfile record and updates User.onboardingCompleted flag
 * @performance Target <500ms response time with database transaction
 */

// Validation schema for onboarding completion - matches frontend types
const OnboardingSchema = z.object({
  industry: z.string().min(1, 'Industry is required'),
  role: z.string().min(1, 'Role is required'),
  organizationSize: z.enum(['startup', 'smb', 'enterprise']),
  techComfortLevel: z.number().int().min(1).max(10)
})

export async function POST(req: NextRequest) {
  try {
    // Check authentication - use request context for better session handling
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await req.json()
    
    // Debug logging to understand the incoming data
    console.log('Onboarding request body:', JSON.stringify(body, null, 2))
    console.log('Data types received:', {
      industry: typeof body.industry,
      role: typeof body.role,
      organizationSize: typeof body.organizationSize,
      techComfortLevel: typeof body.techComfortLevel
    })

    // Validate request data
    let validatedData
    try {
      validatedData = OnboardingSchema.parse(body)
    } catch (validationError) {
      // Enhanced error logging for debugging
      if (validationError instanceof z.ZodError) {
        console.error('Zod validation errors:', JSON.stringify(validationError.errors, null, 2))
      }
      return NextResponse.json(
        { 
          success: false, 
          error: validationError instanceof z.ZodError 
            ? validationError.errors[0]?.message 
            : 'Invalid data provided' 
        },
        { status: 400 }
      )
    }

    // Use transaction to ensure both operations succeed
    const result = await prisma.$transaction(async (tx) => {
      // Create or update user profile
      const userProfile = await tx.userProfile.upsert({
        where: { userId: session.user.id },
        update: {
          industry: validatedData.industry,
          role: validatedData.role,
          organizationSize: validatedData.organizationSize,
          techComfortLevel: validatedData.techComfortLevel, // Now correctly passed as number
        },
        create: {
          userId: session.user.id,
          industry: validatedData.industry,
          role: validatedData.role,
          organizationSize: validatedData.organizationSize,
          techComfortLevel: validatedData.techComfortLevel, // Now correctly passed as number
        }
      })

      // Mark onboarding as completed
      await tx.user.update({
        where: { id: session.user.id },
        data: { 
          onboardingCompleted: true,
          firstTimeUser: false 
        }
      })

      return userProfile
    })

    // Important: The client MUST call the NextAuth update() function
    // after receiving this response to refresh the JWT token with the new onboarding status
    const response = NextResponse.json({
      success: true,
      data: result,
      message: 'Onboarding completed successfully',
      requiresTokenRefresh: true // Signal to client to update session
    })
    
    return response

  } catch (error) {
    console.error('Onboarding completion error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to complete onboarding' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
