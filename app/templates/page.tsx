// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { Suspense } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { prisma } from '@/lib/prisma'
import { TemplatesClient } from './TemplatesClient'

/**
 * @component TemplatesPage
 * @purpose Server-side protected template selection page with industry filtering
 * @context Critical Phase 0 route for template discovery after onboarding completion
 * @dependencies Server-side auth, user profile data, template system integration
 * @performance Server-side rendering with profile data pre-loaded, <200ms page load
 */
export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  // Server-side authentication check
  const session = await getServerSession(authOptions)
  
  // Redirect if not authenticated
  if (!session?.user?.id) {
    redirect('/auth/signin')
  }
  
  // Check if user completed onboarding
  const onboardingCompleted = await hasCompletedOnboarding(session.user.id)
  if (!onboardingCompleted) {
    redirect('/onboarding')
  }
  
  // Fetch user profile server-side
  const userProfile = await prisma.userProfile.findUnique({
    where: { userId: session.user.id },
    select: {
      industry: true,
      role: true,
      organizationSize: true,
      techComfortLevel: true,
    }
  })
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.history.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Choose Your Template</h1>
            <p className="text-gray-600 mt-1">
              Select a template that matches your needs and goals
            </p>
          </div>
        </div>

        {/* Template Selection */}
        <Suspense fallback={<div>Loading templates...</div>}>
          <TemplatesClient 
            userProfile={userProfile} 
            initialFilters={searchParams}
          />
        </Suspense>
      </div>
    </div>
  )
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
