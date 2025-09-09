import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client'
import { setContext } from '@apollo/client/link/context'

// Create HTTP link to GraphQL endpoint
const httpLink = createHttpLink({
  uri: process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT || '/api/graphql',
})

// Create auth link for authentication headers
const authLink = setContext(async (_, { headers }) => {
  try {
    // Skip during build/static generation or server-side rendering
    if (typeof window === 'undefined' || process.env.NODE_ENV === 'production' && !globalThis.window) {
      return {
        headers: {
          ...headers,
        }
      }
    }
    
    // Additional safety check for Next.js build phase
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return {
        headers: {
          ...headers,
        }
      }
    }
    
    // Import getSession at runtime to avoid circular dependencies
    const { getSession } = await import('next-auth/react')
    const session = await getSession()
    
    return {
      headers: {
        ...headers,
        // Add user ID for database session authentication
        authorization: session?.user?.id ? `Bearer ${session.user.id}` : "",
        // Add session context for GraphQL resolvers
        'x-session-id': session?.user?.id || "",
      }
    }
  } catch (error) {
    // During build, suppress errors and return minimal headers
    if (process.env.NODE_ENV !== 'development') {
      return {
        headers: {
          ...headers,
        }
      }
    }
    console.error('Apollo auth link error:', error)
    return {
      headers: {
        ...headers,
      }
    }
  }
})

// Safe Apollo Client creation with build-time checks
function createApolloClient() {
  // During build phase, create minimal client to prevent SSR issues
  if (typeof window === 'undefined' && process.env.NEXT_PHASE === 'phase-production-build') {
    return new ApolloClient({
      link: httpLink, // Skip auth link during build
      cache: new InMemoryCache(),
      ssrMode: true,
      defaultOptions: {
        watchQuery: {
          errorPolicy: 'ignore',
          fetchPolicy: 'cache-only',
        },
        query: {
          errorPolicy: 'ignore', 
          fetchPolicy: 'cache-only',
        },
      },
    })
  }

  return new ApolloClient({
    link: authLink.concat(httpLink),
    cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          // Documents with smart caching and pagination support
          documents: {
            keyArgs: ['filter', ['status', 'type', 'organizationId']],
            merge(existing = [], incoming, { args, readField }) {
              // Handle pagination if implemented
              if (args?.after) {
                return [...existing, ...incoming]
              }
              return incoming
            },
          },
          
          // Workstreams with organization-based caching
          workstreams: {
            keyArgs: ['organizationId', 'status'],
            merge(existing = [], incoming) {
              return incoming
            },
          },
          
          // Single document queries - always merge for real-time updates
          document: {
            merge: true
          },
          
          // User profile data - cache for longer periods
          me: {
            merge: true
          },
          
          // Organizations list
          organizations: {
            merge(existing = [], incoming) {
              return incoming
            },
          },
        },
      },
      
      // Document type policies
      Document: {
        keyFields: ['id'],
        fields: {
          // Collaborators can change frequently
          collaborators: {
            merge: false // Always replace the array completely
          },
          
          // Content should be deeply merged for partial updates
          content: {
            merge: true
          },
          
          // Permissions can change, don't cache aggressively
          permissions: {
            merge: false
          },
          
          // Version info should always be fresh
          version: {
            merge: false
          }
        }
      },
      
      // User type policies  
      User: {
        keyFields: ['id'],
        fields: {
          // Organizations membership can change
          organizations: {
            merge: false
          },
          
          // Profile data can be merged
          profile: {
            merge: true
          }
        }
      },
      
      // Organization type policies
      Organization: {
        keyFields: ['id'],
        fields: {
          // Members list changes frequently
          members: {
            merge: false
          },
          
          // Stats can be additive
          stats: {
            merge: true
          }
        }
      },
      
      // Workstream type policies
      Workstream: {
        keyFields: ['id'],
        fields: {
          // Steps can be reordered/modified
          steps: {
            merge: false
          },
          
          // Metadata can be merged
          metadata: {
            merge: true
          }
        }
      }
    },
    
    // Optimize garbage collection
    possibleTypes: {
      // Add any union/interface types here if needed
    },
    
    // Cache data normalization
    dataIdFromObject: (object: any) => {
      // Custom cache key generation for complex objects
      if (object.__typename && object.id) {
        return `${object.__typename}:${object.id}`
      }
      return undefined
    }
  }),
  defaultOptions: {
    watchQuery: {
      errorPolicy: 'all',
      fetchPolicy: 'cache-and-network', // Always show cached data first, then network
      nextFetchPolicy: 'cache-first', // Subsequent requests use cache
    },
    query: {
      errorPolicy: 'all',
      fetchPolicy: 'cache-first', // Prioritize cache for queries
    },
    mutate: {
      errorPolicy: 'all',
      refetchQueries: 'active', // Refetch active queries after mutations
    },
    },
  })
}

// Create the client instance
export const client = createApolloClient()

// Default export for compatibility
export default client

// Helper function to get client (for use in server-side operations)
export function getClient() {
  return client
}

// Cache management utilities
export const cacheUtils = {
  // Clear specific query from cache
  evictQuery: (queryName: string, variables?: any) => {
    client.cache.evict({
      fieldName: queryName,
      args: variables,
    })
    client.cache.gc() // Garbage collect orphaned references
  },

  // Update document in cache after mutation
  updateDocumentCache: (documentId: string, updates: any) => {
    client.cache.modify({
      id: client.cache.identify({ __typename: 'Document', id: documentId }),
      fields: {
        ...updates
      }
    })
  },

  // Invalidate all document-related queries
  invalidateDocuments: () => {
    client.cache.evict({ fieldName: 'documents' })
    client.cache.evict({ fieldName: 'document' })
    client.cache.gc()
  },

  // Optimistic response for document creation
  optimisticDocument: (tempId: string, input: any) => ({
    __typename: 'Document',
    id: tempId,
    ...input,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isOptimistic: true
  }),

  // Smart cache invalidation based on operation type
  smartInvalidate: (operationType: 'CREATE' | 'UPDATE' | 'DELETE', entityType: string, id?: string) => {
    switch (operationType) {
      case 'CREATE':
        // Invalidate list queries to include new item
        client.cache.evict({ fieldName: `${entityType.toLowerCase()}s` })
        break
      case 'UPDATE':
        // Update specific item, keep lists
        if (id) {
          client.refetchQueries({
            include: [`${entityType.toLowerCase()}s`]
          })
        }
        break
      case 'DELETE':
        // Remove item and invalidate lists
        if (id) {
          client.cache.evict({ id: client.cache.identify({ __typename: entityType, id }) })
        }
        client.cache.evict({ fieldName: `${entityType.toLowerCase()}s` })
        break
    }
    client.cache.gc()
  }
}

// Cache policies for different query types
export const cacheConfig = {
  // Cache for 5 minutes, background refetch
  shortLived: {
    fetchPolicy: 'cache-first' as const,
    nextFetchPolicy: 'cache-and-network' as const,
  },
  
  // Cache for 1 hour, no background refetch
  longLived: {
    fetchPolicy: 'cache-first' as const,
    nextFetchPolicy: 'cache-first' as const,
  },
  
  // Always fetch fresh data
  realTime: {
    fetchPolicy: 'network-only' as const,
  },

  // For static/rarely changing data
  persistent: {
    fetchPolicy: 'cache-first' as const,
    nextFetchPolicy: 'cache-only' as const,
  }
}