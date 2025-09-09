// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { CompanyOnboardingData, getOrganizationSize } from '@/features/onboarding/types'

/**
 * @api POST /api/onboarding/company
 * @purpose Complete comprehensive company onboarding with rich company profile data
 * @body CompanyOnboardingData - comprehensive company foundation, business context, and user role
 * @returns { success: boolean, data: UserProfile, message: string }
 * @authentication Required - uses NextAuth server session
 * @database Creates UserProfile with rich company data and updates User.onboardingCompleted
 * @performance Target <500ms response time with database transaction
 */

// Validation schema for comprehensive company onboarding
const CompanyOnboardingSchema = z.object({
  // Phase 1: Company Foundation
  companyName: z.string().min(1, 'Company name is required'),
  companyWebsite: z.string().url('Valid website URL is required'),
  industry: z.string().min(1, 'Industry is required'),
  employeeCount: z.string().min(1, 'Employee count is required'),
  yearlyGoals: z.string().min(10, 'Please provide more detail about your yearly goals'),

  // Phase 2: Business Context  
  mainCustomers: z.string().min(10, 'Please provide more detail about your customers'),
  biggestChallenge: z.string().min(10, 'Please provide more detail about your biggest challenge'),
  competitiveDifference: z.string().min(10, 'Please provide more detail about your competitive difference'),

  // Phase 3: User Role
  userRole: z.string().min(1, 'Your role is required'),
  personalGoals: z.string().min(10, 'Please provide more detail about your personal goals'),
  roleChallenges: z.string().min(10, 'Please provide more detail about your role challenges'),
})

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await req.json()
    
    // Debug logging
    console.log('Company onboarding request:', JSON.stringify(body, null, 2))

    // Validate request data
    let validatedData
    try {
      validatedData = CompanyOnboardingSchema.parse(body)
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        console.error('Company onboarding validation errors:', JSON.stringify(validationError.errors, null, 2))
        return NextResponse.json(
          { 
            success: false, 
            error: validationError.errors[0]?.message || 'Invalid data provided',
            details: validationError.errors
          },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { success: false, error: 'Invalid data provided' },
        { status: 400 }
      )
    }

    // Parse and process the data with validation
    const employeeCount = parseInt(validatedData.employeeCount, 10)
    if (isNaN(employeeCount) || employeeCount < 1) {
      return NextResponse.json(
        { success: false, error: 'Employee count must be a valid positive number' },
        { status: 400 }
      )
    }
    const organizationSize = getOrganizationSize(employeeCount)
    
    // Parse comma-separated lists
    const yearlyGoalsArray = validatedData.yearlyGoals
      .split(',')
      .map(goal => goal.trim())
      .filter(goal => goal.length > 0)
    
    const personalGoalsArray = validatedData.personalGoals
      .split(',')
      .map(goal => goal.trim())
      .filter(goal => goal.length > 0)
    
    const roleChallengesArray = validatedData.roleChallenges
      .split(',')
      .map(challenge => challenge.trim())
      .filter(challenge => challenge.length > 0)

    // Use transaction to ensure data consistency
    const result = await prisma.$transaction(async (tx) => {
      // Create comprehensive user profile with rich company data
      const userProfile = await tx.userProfile.upsert({
        where: { userId: session.user.id },
        update: {
          // Basic profile fields (for backward compatibility)
          industry: validatedData.industry,
          role: validatedData.userRole,
          organizationSize: organizationSize,
          techComfortLevel: 5, // Default for now

          // Store comprehensive data in preferences JSON field
          preferences: {
            // Company Foundation
            companyName: validatedData.companyName,
            companyWebsite: validatedData.companyWebsite,
            employeeCount: employeeCount,
            yearlyGoals: yearlyGoalsArray,

            // Business Context
            mainCustomers: validatedData.mainCustomers,
            biggestChallenge: validatedData.biggestChallenge,
            competitiveDifference: validatedData.competitiveDifference,

            // Personal Goals and Challenges
            personalGoals: personalGoalsArray,
            roleChallenges: roleChallengesArray,

            // Metadata
            onboardingVersion: 'company-v1',
            completedAt: new Date().toISOString(),
          }
        },
        create: {
          userId: session.user.id,
          // Basic profile fields
          industry: validatedData.industry,
          role: validatedData.userRole,
          organizationSize: organizationSize,
          techComfortLevel: 5,

          // Comprehensive company data
          preferences: {
            companyName: validatedData.companyName,
            companyWebsite: validatedData.companyWebsite,
            employeeCount: employeeCount,
            yearlyGoals: yearlyGoalsArray,
            mainCustomers: validatedData.mainCustomers,
            biggestChallenge: validatedData.biggestChallenge,
            competitiveDifference: validatedData.competitiveDifference,
            personalGoals: personalGoalsArray,
            roleChallenges: roleChallengesArray,
            onboardingVersion: 'company-v1',
            completedAt: new Date().toISOString(),
          }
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

    console.log('Company onboarding completed successfully:', {
      userId: session.user.id,
      companyName: validatedData.companyName,
      industry: validatedData.industry,
      organizationSize
    })

    return NextResponse.json({
      success: true,
      data: result,
      message: 'Company profile created successfully'
    })

  } catch (error) {
    console.error('Company onboarding error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to complete company onboarding' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
