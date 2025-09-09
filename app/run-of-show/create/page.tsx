// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { Suspense } from 'react'
import { RunOfShowCreateClient } from './RunOfShowCreateClient'

async function RunOfShowCreateContent() {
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
  
  return <RunOfShowCreateClient />
}

// Loading component
function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-cyan-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Preparing your Run of Show experience...</p>
      </div>
    </div>
  )
}

export default function RunOfShowCreatePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <RunOfShowCreateContent />
    </Suspense>
  )
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
