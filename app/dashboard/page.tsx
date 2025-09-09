// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardClient } from './DashboardClient'
import { prisma } from '@/lib/prisma'

export default async function DashboardPage() {
  // Server-side authentication check
  const session = await getServerSession(authOptions)
  
  // Redirect if not authenticated
  if (!session?.user?.id) {
    redirect('/auth/signin')
  }
  
  // Note: Onboarding check is handled by middleware to prevent redirect loops
  // The middleware (middleware.ts) ensures only users who completed onboarding
  // can access this page, using the JWT token as the single source of truth
  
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
  
  return <DashboardClient userProfile={userProfile} userName={session.user.name || 'User'} />
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'