'use client'

import { useRouter } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, BookOpen, Users, Target, Lightbulb, CheckCircle, Clock, Loader2, LogOut } from 'lucide-react'
import { useState, useEffect } from 'react'
import type { SimpleUserProfile } from '@/features/onboarding/types'
import { RunOfShowList } from '@/features/run-of-show/components/library/RunOfShowList'

interface PersonalizedGuidance {
  title: string
  description: string
  ctaText: string
  ctaAction: () => void
  icon: string
  estimatedTime: string
  colorScheme: string
}

interface DashboardStats {
  documentsCreated: number
  documentsInProgress: number
  documentsCompleted: number
  availableTemplates: number
  averageTimeToComplete: string
  userContext: {
    industry?: string
    role?: string
    organizationSize?: string
    techComfortLevel?: number
  }
  personalizedRecommendations: Array<{
    id: string
    title: string
    description: string
    type: string
    priority: 'high' | 'medium' | 'low'
    estimatedTime: string
  }>
}

interface DashboardClientProps {
  userProfile: SimpleUserProfile | null
  userName: string
}

/**
 * @component DashboardClient
 * @purpose Personalized dashboard with industry/role-specific recommendations and template guidance
 * @context Main landing page after onboarding completion - drives user to template selection
 * @dependencies User profile data for personalization, template system for recommendations
 * @performance Complex personalization logic - 170+ lines but optimized for user experience
 */
export function DashboardClient({ userProfile, userName }: DashboardClientProps) {
  const router = useRouter()
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)

  // Fetch real dashboard statistics
  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setIsLoadingStats(true)
        setStatsError(null)
        
        const response = await fetch('/api/dashboard/stats')
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard stats')
        }
        
        const data = await response.json()
        setDashboardStats(data.stats)
      } catch (error) {
        console.error('Error fetching dashboard stats:', error)
        setStatsError('Unable to load dashboard statistics')
      } finally {
        setIsLoadingStats(false)
      }
    }

    fetchDashboardStats()
  }, [])

  const generatePersonalizedGuidance = (profile: SimpleUserProfile | null): PersonalizedGuidance[] => {
    if (!profile) {
      return [
        {
          title: "Start with Templates",
          description: "Browse our template library to find the perfect starting point for your project",
          ctaText: "Browse Templates",
          ctaAction: () => router.push('/templates'),
          icon: "📋",
          estimatedTime: "3 minutes",
          colorScheme: "bg-blue-50 border-blue-200 text-blue-800"
        },
        {
          title: "Create Your First Playbook",
          description: "Begin with a simple playbook to get familiar with our AI-powered creation process",
          ctaText: "Create Playbook",
          ctaAction: () => router.push('/playbook/create'),
          icon: "📖",
          estimatedTime: "10 minutes",
          colorScheme: "bg-green-50 border-green-200 text-green-800"
        }
      ]
    }

    const guidance: PersonalizedGuidance[] = []

    // Industry-specific recommendations
    if (profile.industry === 'Healthcare') {
      if (profile.role === 'Executive' || profile.role === 'Manager') {
        guidance.push({
          title: "Healthcare Strategy Playbook",
          description: "Create a comprehensive strategy for patient care management, compliance, and operational excellence in healthcare settings.",
          ctaText: "Create Healthcare Strategy",
          ctaAction: () => router.push('/templates?industry=healthcare'),
          icon: "🏥",
          estimatedTime: profile.techComfortLevel && profile.techComfortLevel < 5 ? "20 minutes" : "15 minutes",
          colorScheme: "bg-emerald-50 border-emerald-200 text-emerald-800"
        })
      } else {
        guidance.push({
          title: "Patient Care Management Playbook",
          description: "Streamline patient workflows, improve care coordination, and ensure quality standards in your healthcare facility.",
          ctaText: "Plan Care Management",
          ctaAction: () => router.push('/templates?template=healthcare-care'),
          icon: "💉",
          estimatedTime: "12 minutes",
          colorScheme: "bg-blue-50 border-blue-200 text-blue-800"
        })
      }
    } else if (profile.industry === 'Technology') {
      if (profile.role === 'Executive') {
        guidance.push({
          title: "AI Implementation Playbook",
          description: "Guide your organization through digital transformation with AI integration strategies and best practices.",
          ctaText: "Plan AI Strategy",
          ctaAction: () => router.push('/templates?template=ai-implementation'),
          icon: "🤖",
          estimatedTime: "20 minutes",
          colorScheme: "bg-purple-50 border-purple-200 text-purple-800"
        })
      } else {
        guidance.push({
          title: "Software Development Playbook",
          description: "Establish development workflows, sprint planning, and quality assurance processes for your tech team.",
          ctaText: "Create Dev Process",
          ctaAction: () => router.push('/templates?template=software-dev'),
          icon: "💻",
          estimatedTime: "15 minutes",
          colorScheme: "bg-indigo-50 border-indigo-200 text-indigo-800"
        })
      }
    } else if (profile.industry === 'Non-profit') {
      guidance.push({
        title: "Fundraising Operations Playbook",
        description: "Organize donor outreach, grant applications, and fundraising campaign management for maximum impact.",
        ctaText: "Plan Fundraising",
        ctaAction: () => router.push('/templates?template=fundraising'),
        icon: "🎯",
        estimatedTime: "12 minutes",
        colorScheme: "bg-pink-50 border-pink-200 text-pink-800"
      })
    } else {
      guidance.push({
        title: "Strategic Planning Playbook",
        description: "Create comprehensive strategic plans tailored to your industry and organizational goals.",
        ctaText: "Plan Strategy",
        ctaAction: () => router.push('/templates?industry=' + profile.industry?.toLowerCase()),
        icon: "📊",
        estimatedTime: "18 minutes",
        colorScheme: "bg-orange-50 border-orange-200 text-orange-800"
      })
    }

    // Organization size specific recommendations
    if (profile.organizationSize === 'Startup (1-10 employees)') {
      guidance.push({
        title: "Startup Growth Playbook",
        description: "Scale your startup with proven strategies for team building, product development, and market expansion.",
        ctaText: "Plan Growth Strategy",
        ctaAction: () => router.push('/templates?template=startup-growth'),
        icon: "🚀",
        estimatedTime: "15 minutes",
        colorScheme: "bg-green-50 border-green-200 text-green-800"
      })
    } else if (profile.organizationSize === 'Enterprise (500+ employees)') {
      guidance.push({
        title: "Enterprise Process Playbook",
        description: "Standardize processes, improve efficiency, and manage change across large-scale organizational initiatives.",
        ctaText: "Standardize Processes",
        ctaAction: () => router.push('/templates?template=enterprise-process'),
        icon: "🏢",
        estimatedTime: "25 minutes",
        colorScheme: "bg-slate-50 border-slate-200 text-slate-800"
      })
    } else {
      guidance.push({
        title: "Team Collaboration Playbook",
        description: "Enhance team productivity and collaboration with structured workflows and communication strategies.",
        ctaText: "Improve Collaboration",
        ctaAction: () => router.push('/templates?template=team-collaboration'),
        icon: "👥",
        estimatedTime: "12 minutes",
        colorScheme: "bg-cyan-50 border-cyan-200 text-cyan-800"
      })
    }

    // For less technical users, add a templates recommendation
    if (profile.techComfortLevel && profile.techComfortLevel < 5) {
      guidance.push({
        title: "Browse Templates",
        description: "Start with pre-built templates designed for your industry. Easy to customize without technical expertise.",
        ctaText: "View Templates",
        ctaAction: () => router.push('/templates'),
        icon: "📋",
        estimatedTime: "5 minutes",
        colorScheme: "bg-amber-50 border-amber-200 text-amber-800"
      })
    }

    return guidance.slice(0, 3) // Return top 3 recommendations
  }

  const personalizedGuidance = generatePersonalizedGuidance(userProfile)

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Welcome Header with Run of Show Focus */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Welcome back, {userName}! 👋
            </h1>
            <p className="text-lg text-gray-600 mb-3">
              Ready to see how this platform transforms business operations?
            </p>
            <div className="bg-gradient-to-r from-emerald-50 to-cyan-50 p-4 rounded-lg border border-emerald-200">
              <p className="text-gray-700">
                <span className="font-semibold text-emerald-700">We recommend starting with creating a 'Run of Show'</span> - 
                think of it as an SOP on steroids. While traditional consultants create static procedures, 
                a Run of Show maps your ENTIRE process with stakeholders, timing, and strategic insights.
              </p>
              <Button 
                onClick={() => router.push('/run-of-show/create')}
                className="mt-3 bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-600 hover:to-cyan-700 text-white"
              >
                <Target className="w-4 h-4 mr-2" />
                🎬 Let's Create Your First Run of Show - 10 minutes to wow
              </Button>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <Button 
              onClick={() => router.push('/run-of-show/create')}
              className="bg-gradient-to-r from-emerald-500 to-cyan-600 hover:from-emerald-600 hover:to-cyan-700 text-white items-center gap-2"
            >
              <Target className="w-4 h-4" />
              Create Run of Show
            </Button>
            <Button 
              onClick={() => router.push('/playbook/create?skip=true')}
              variant="outline"
              className="items-center gap-2"
            >
              <Lightbulb className="w-4 h-4" />
              AI Playbook Creator
            </Button>
            <Button 
              onClick={() => router.push('/templates')}
              variant="outline"
              className="items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              Browse Templates
            </Button>
            {/* Development: Reset Onboarding Button */}
            {process.env.NODE_ENV === 'development' && (
              <Button 
                onClick={async () => {
                  const response = await fetch('/api/debug/reset-onboarding', { method: 'POST' })
                  const result = await response.json()
                  if (result.success) {
                    window.location.href = '/onboarding'
                  } else {
                    alert('Reset failed: ' + result.error)
                  }
                }}
                variant="outline"
                className="items-center gap-2 border-orange-300 text-orange-600 hover:bg-orange-50"
              >
                <Target className="w-4 h-4" />
                Test New Onboarding
              </Button>
            )}
            <Button 
              onClick={() => signOut({ callbackUrl: '/auth/signin' })}
              variant="ghost"
              className="items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Progress Indicator */}
        {userProfile && (
          <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border">
            <div className="flex items-center gap-4">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-gray-900">Your Journey</h3>
                <p className="text-sm text-gray-600">
                  Profile Complete → 
                  <span className="text-blue-600 font-medium"> Ready to Create </span> → 
                  Scale & Share
                </p>
              </div>
              <Badge variant="secondary" className="ml-auto">
                {userProfile.industry} • {userProfile.role}
              </Badge>
            </div>
          </div>
        )}
      </div>

      {/* Personalized Recommendations */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        {personalizedGuidance.map((guidance, index) => (
          <Card key={index} className={`hover:shadow-lg transition-shadow cursor-pointer ${guidance.colorScheme} border-2`}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{guidance.icon}</span>
                <Badge variant="outline" className="text-xs">
                  <Clock className="w-3 h-3 mr-1" />
                  {guidance.estimatedTime}
                </Badge>
              </div>
              <CardTitle className="text-lg leading-tight">
                {guidance.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-sm text-gray-700 mb-4 line-clamp-3">
                {guidance.description}
              </p>
              <Button 
                onClick={guidance.ctaAction}
                className="w-full justify-between group"
                variant="default"
              >
                {guidance.ctaText}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Run of Show Knowledge Library */}
      <div className="mb-8">
        <RunOfShowList />
      </div>

      {/* Quick Stats - Real User Data */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Documents Created</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingStats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm text-gray-500">Loading...</span>
              </div>
            ) : statsError ? (
              <div className="text-sm text-red-500">Error loading</div>
            ) : (
              <>
                <div className="text-2xl font-bold text-cyan-600">
                  {dashboardStats?.documentsCreated === 0 
                    ? 'Your first' 
                    : dashboardStats?.documentsCreated || 0
                  }
                </div>
                <div className="text-gray-600">
                  {dashboardStats?.documentsCreated === 0 
                    ? 'Playbook awaits' 
                    : `Total created`
                  }
                </div>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Templates Available</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingStats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm text-gray-500">Loading...</span>
              </div>
            ) : statsError ? (
              <div className="text-sm text-red-500">Error loading</div>
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">
                  {dashboardStats?.availableTemplates || '17+'}
                </div>
                <div className="text-gray-600">
                  {dashboardStats?.userContext.industry 
                    ? `${dashboardStats.userContext.industry}-specific` 
                    : 'Industry-specific'
                  }
                </div>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Personalized For</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingStats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm text-gray-500">Loading...</span>
              </div>
            ) : statsError ? (
              <div className="text-sm text-red-500">Error loading</div>
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">You</div>
                <div className="text-gray-600">
                  {dashboardStats?.userContext.industry || userProfile?.industry || 'All Industries'}
                </div>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Average Time</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingStats ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm text-gray-500">Loading...</span>
              </div>
            ) : statsError ? (
              <div className="text-sm text-red-500">Error loading</div>
            ) : (
              <>
                <div className="text-2xl font-bold text-purple-600">
                  {dashboardStats?.averageTimeToComplete || '<15min'}
                </div>
                <div className="text-gray-600">
                  {dashboardStats?.documentsCreated === 0 
                    ? 'First playbook' 
                    : 'To complete'
                  }
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}