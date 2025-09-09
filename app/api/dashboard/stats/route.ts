// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/dashboard/stats
 * Returns real user-specific dashboard statistics
 * Replaces hardcoded dashboard metrics with actual data
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = session.user.id

    // Get user with documents and profile
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        ownedDocuments: {
          select: {
            id: true,
            title: true,
            status: true,
            type: true,
            createdAt: true,
            updatedAt: true
          }
        },
        userProfile: {
          select: {
            industry: true,
            role: true,
            organizationSize: true,
            techComfortLevel: true,
            primaryGoals: true,
            challenges: true,
            completedSteps: true,
            createdAt: true,
            updatedAt: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const userProfile = user.userProfile
    const documents = user.ownedDocuments

    // Calculate real user statistics
    const stats = {
      // Document Statistics
      documentsCreated: documents.length,
      documentsInProgress: documents.filter(doc => 
        doc.status === 'DRAFT' || doc.status === 'REVIEW' || doc.status === 'UPDATING'
      ).length,
      documentsCompleted: documents.filter(doc => 
        doc.status === 'PUBLISHED' || doc.status === 'ACTIVE'
      ).length,
      
      // Document Types Breakdown
      documentsByType: {
        playbooks: documents.filter(doc => doc.type === 'PLAYBOOK').length,
        policies: documents.filter(doc => doc.type === 'POLICY').length,
        strategies: documents.filter(doc => doc.type === 'STRATEGY').length,
        workstreams: documents.filter(doc => doc.type === 'WORKSTREAM').length,
      },

      // User Journey Progress
      onboardingComplete: userProfile?.completedSteps?.length || 0,
      profileCompleteness: calculateProfileCompleteness(userProfile),
      
      // Time-based Statistics
      averageTimeToComplete: await calculateAverageCompletionTime(userId),
      recentActivity: documents
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 3)
        .map(doc => ({
          id: doc.id,
          title: doc.title,
          type: doc.type,
          status: doc.status,
          lastUpdated: doc.updatedAt
        })),

      // Personalization Data
      userContext: {
        industry: userProfile?.industry,
        role: userProfile?.role,
        organizationSize: userProfile?.organizationSize,
        techComfortLevel: userProfile?.techComfortLevel,
        joinedDate: userProfile?.createdAt,
        lastActiveDate: userProfile?.updatedAt
      },

      // Templates and Recommendations
      availableTemplates: await getAvailableTemplatesCount(userProfile?.industry),
      personalizedRecommendations: await getPersonalizedRecommendations(userProfile)
    }

    return NextResponse.json({ stats })

  } catch (error) {
    console.error('Dashboard stats API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    )
  }
}

/**
 * Calculate profile completeness percentage
 */
function calculateProfileCompleteness(profile: any): number {
  const requiredFields = [
    'industry',
    'role', 
    'organizationSize',
    'techComfortLevel',
    'primaryGoals',
    'challenges'
  ]

  const completedFields = requiredFields.filter(field => {
    const value = profile[field]
    return value !== null && value !== undefined && 
           (Array.isArray(value) ? value.length > 0 : String(value).trim() !== '')
  })

  return Math.round((completedFields.length / requiredFields.length) * 100)
}

/**
 * Calculate average time to complete documents
 */
async function calculateAverageCompletionTime(userId: string): Promise<string> {
  try {
    const completedDocs = await prisma.document.findMany({
      where: {
        ownerId: userId,
        status: { in: ['PUBLISHED', 'ACTIVE'] },
        createdAt: { not: null },
        updatedAt: { not: null }
      },
      select: {
        createdAt: true,
        updatedAt: true
      }
    })

    if (completedDocs.length === 0) {
      return 'No completed documents yet'
    }

    const totalMinutes = completedDocs.reduce((acc, doc) => {
      const diffMs = new Date(doc.updatedAt).getTime() - new Date(doc.createdAt).getTime()
      return acc + (diffMs / (1000 * 60)) // Convert to minutes
    }, 0)

    const avgMinutes = Math.round(totalMinutes / completedDocs.length)
    
    if (avgMinutes < 60) {
      return `${avgMinutes} min`
    } else {
      const hours = Math.floor(avgMinutes / 60)
      const minutes = avgMinutes % 60
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
    }

  } catch (error) {
    console.error('Error calculating completion time:', error)
    return 'Unable to calculate'
  }
}

/**
 * Get available templates count (industry-specific)
 */
async function getAvailableTemplatesCount(industry?: string): Promise<number> {
  try {
    // For now, return a base count that could be enhanced with actual template data
    const baseTemplates = 12 // Base templates available to all users
    const industryBonus = industry ? 5 : 0 // Additional industry-specific templates
    
    return baseTemplates + industryBonus
  } catch (error) {
    console.error('Error getting templates count:', error)
    return 10 // Fallback count
  }
}

/**
 * Get personalized recommendations based on user profile
 */
async function getPersonalizedRecommendations(profile: any): Promise<Array<{
  id: string;
  title: string;
  description: string;
  type: string;
  priority: 'high' | 'medium' | 'low';
  estimatedTime: string;
}>> {
  const recommendations: any[] = []

  // Onboarding-based recommendations
  if (!profile.completedSteps || profile.completedSteps.length < 5) {
    recommendations.push({
      id: 'complete-onboarding',
      title: 'Complete Your Profile Setup',
      description: 'Finish setting up your profile for personalized recommendations',
      type: 'onboarding',
      priority: 'high',
      estimatedTime: '5 min'
    })
  }

  // Industry-specific recommendations
  if (profile.industry) {
    recommendations.push({
      id: `${profile.industry.toLowerCase()}-playbook`,
      title: `${profile.industry} AI Implementation Playbook`,
      description: `Specialized guidance for AI adoption in ${profile.industry}`,
      type: 'playbook',
      priority: 'high',
      estimatedTime: '20 min'
    })
  }

  // Role-based recommendations
  if (profile.role?.includes('Executive') || profile.role?.includes('CEO') || profile.role?.includes('CTO')) {
    recommendations.push({
      id: 'executive-strategy',
      title: 'Executive AI Strategy Framework',
      description: 'High-level strategic planning for AI transformation',
      type: 'strategy',
      priority: 'high',
      estimatedTime: '25 min'
    })
  }

  // Tech comfort level recommendations
  if (profile.techComfortLevel && profile.techComfortLevel <= 4) {
    recommendations.push({
      id: 'non-technical-guide',
      title: 'Non-Technical Leader\'s AI Guide',
      description: 'AI implementation guidance without technical jargon',
      type: 'guide',
      priority: 'medium',
      estimatedTime: '15 min'
    })
  }

  // Default recommendation if no specific ones match
  if (recommendations.length === 0) {
    recommendations.push({
      id: 'getting-started',
      title: 'AI Implementation Quick Start',
      description: 'Essential first steps for any organization',
      type: 'playbook',
      priority: 'medium',
      estimatedTime: '15 min'
    })
  }

  return recommendations.slice(0, 3) // Return top 3 recommendations
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'