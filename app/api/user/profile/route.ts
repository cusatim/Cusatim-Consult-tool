// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

/**
 * @api GET/PATCH /api/user/profile  
 * @purpose Retrieve or update user profile data for dashboard personalization
 * @returns GET: { success: boolean, data: UserProfile | null }
 * @body PATCH: { industry?: string, role?: string, organizationSize?: string, techComfortLevel?: number }
 * @returns PATCH: { success: boolean, data: UserProfile, message: string }
 * @authentication Required - uses getAuthContext helper
 * @database UserProfile model operations (findUnique, upsert)
 * @performance GET <200ms, PATCH <300ms with database update
 */

// Schema for profile updates (partial)
const ProfileUpdateSchema = z.object({
  industry: z.string().optional(),
  role: z.string().optional(),
  organizationSize: z.enum(['startup', 'smb', 'enterprise']).optional(),
  techComfortLevel: z.number().int().min(1).max(10).optional()
}).partial()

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

    // Get user profile
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId: auth.user.id }
    })

    return NextResponse.json({
      success: true,
      data: userProfile
    })

  } catch (error) {
    console.error('Profile fetch error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch profile' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  try {
    // Check authentication
    const auth = await getAuthContext()
    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await req.json()

    // Validate request data
    let validatedData
    try {
      validatedData = ProfileUpdateSchema.parse(body)
    } catch (validationError) {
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

    // Update user profile
    const updatedProfile = await prisma.userProfile.upsert({
      where: { userId: auth.user.id },
      update: validatedData,
      create: {
        userId: auth.user.id,
        ...validatedData
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedProfile,
      message: 'Profile updated successfully'
    })

  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update profile' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
