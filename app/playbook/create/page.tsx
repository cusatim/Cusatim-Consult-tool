// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { Suspense } from 'react'
import { PlaybookCreateClient } from './PlaybookCreateClient'

async function PlaybookCreateContent() {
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
  
  return <PlaybookCreateClient />
}

// Loading component
function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Preparing your playbook experience...</p>
      </div>
    </div>
  )
}

export default function PlaybookCreatePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <PlaybookCreateContent />
    </Suspense>
  )
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
