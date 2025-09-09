'use client'

import { ApolloProvider } from '@apollo/client/react'
import { PropsWithChildren, useMemo } from 'react'
import apolloClient from '@/lib/apollo-client'

export function CustomApolloProvider({ children }: PropsWithChildren) {
  // Memoize client to prevent recreation during hydration
  const client = useMemo(() => {
    // During SSR, return a minimal client to prevent hydration mismatches
    return apolloClient
  }, [])
  
  // Prevent rendering during SSR mismatches
  if (typeof window === 'undefined' && process.env.NEXT_PHASE === 'phase-production-build') {
    return <>{children}</>
  }

  return (
    <ApolloProvider client={client}>
      {children}
    </ApolloProvider>
  )
}