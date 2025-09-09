'use client'

import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react'
import { ReactNode } from 'react'

interface SessionProviderProps {
  children: ReactNode
}

export function SessionProvider({ children }: SessionProviderProps) {
  // During build phase, skip SessionProvider to prevent prerendering errors
  if (typeof window === 'undefined' && process.env.NEXT_PHASE === 'phase-production-build') {
    return <>{children}</>
  }

  return (
    <NextAuthSessionProvider
      // Prevent session fetching during build
      refetchInterval={0}
      refetchOnWindowFocus={false}
    >
      {children}
    </NextAuthSessionProvider>
  )
}