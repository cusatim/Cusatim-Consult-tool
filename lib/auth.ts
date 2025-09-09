// Import polyfills first to fix 'self is not defined' error
import './polyfills.js'
import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'
import GitHubProvider from 'next-auth/providers/github'
import bcrypt from 'bcryptjs'
import { prisma } from './prisma'

// Dynamic NextAuth URL for port-agnostic development
const getNextAuthUrl = () => {
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL
  }
  
  // For development, dynamically determine URL based on PORT
  const port = process.env.PORT || '3000'
  return `http://localhost:${port}`
}

export const authOptions: NextAuthOptions = {
  // Removed PrismaAdapter - not compatible with JWT strategy
  providers: [
    // Credentials provider for email/password authentication
    CredentialsProvider({
      id: 'credentials',
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email
          }
        })

        if (!user || !user.password) {
          return null
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        )

        if (!isPasswordValid) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      }
    }),

    // Only include OAuth providers if credentials are configured
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [
      GoogleProvider({
        clientId: process.env.AUTH_GOOGLE_ID,
        clientSecret: process.env.AUTH_GOOGLE_SECRET,
      })
    ] : []),

    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET ? [
      GitHubProvider({
        clientId: process.env.AUTH_GITHUB_ID,
        clientSecret: process.env.AUTH_GITHUB_SECRET,
      })
    ] : []),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days - reduced from 30 for better security
    updateAge: 24 * 60 * 60, // Refresh token every 24 hours for rotation
  },
  callbacks: {
    async jwt({ token, user, account, trigger }) {
      // Initial sign in
      if (account && user) {
        // Log successful sign in
        await logAuditEvent({
          userId: user.id,
          action: 'signin_success',
          resource: 'auth',
          resourceId: user.id,
          timestamp: new Date(),
          success: true,
          metadata: { 
            provider: account.provider,
            email: user.email 
          }
        })
        
        // Fetch user's onboarding status from database
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { onboardingCompleted: true, firstTimeUser: true }
        })
        
        return {
          ...token,
          id: user.id,
          email: user.email,
          name: user.name,
          onboardingCompleted: dbUser?.onboardingCompleted ?? false,
          firstTimeUser: dbUser?.firstTimeUser ?? true,
          // Add token rotation fields
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
        }
      }
      
      // Only refresh token on explicit update trigger (not automatic rotation)
      // This prevents database calls on every middleware request
      if (trigger === 'update') {
        // Always refresh onboarding status from database on token updates
        // This ensures the token reflects the current database state
        if (token.id) {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: { 
              onboardingCompleted: true, 
              firstTimeUser: true,
              email: true,
              name: true
            }
          })
          
          if (dbUser) {
            return {
              ...token,
              onboardingCompleted: dbUser.onboardingCompleted,
              firstTimeUser: dbUser.firstTimeUser,
              email: dbUser.email,
              name: dbUser.name,
              iat: Math.floor(Date.now() / 1000),
              exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // Extend by 7 days
            }
          }
        }
        
        return {
          ...token,
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // Extend by 7 days
        }
      }
      
      return token
    },
    async session({ session, token }) {
      // Send properties to the client
      if (session.user) {
        session.user.id = token.id as string
        session.user.email = token.email as string
        session.user.name = token.name as string
      }
      
      // Add session expiry info for client-side handling
      session.expires = new Date(token.exp as number * 1000).toISOString()
      
      return session
    },
    
    async signIn({ user, account, profile }) {
      // Rate limit sign in attempts by IP
      // This would need request context which isn't available here
      // We'll handle this in a middleware instead
      
      if (!user?.email) {
        return false
      }
      
      // For OAuth providers, check if user exists or create
      if (account?.provider !== 'credentials') {
        const existingUser = await prisma.user.findUnique({
          where: { email: user.email }
        })
        
        if (!existingUser) {
          // Create user for OAuth sign in
          // New OAuth users start with onboarding incomplete
          await prisma.user.create({
            data: {
              email: user.email,
              name: user.name || profile?.name || null,
              image: user.image || profile?.image || null,
              emailVerified: new Date(),
              onboardingCompleted: false,
              firstTimeUser: true
            }
          })
        }
      }
      
      return true
    },
  },
  pages: {
    signIn: '/auth/signin',
    signOut: '/auth/signout', 
    error: '/auth/error',
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
}

export interface AuthenticatedUser {
  id: string
  email: string
  name: string
  organizationId?: string
  roles?: string[]
}

export interface AuthContext {
  user: AuthenticatedUser | null
  isAuthenticated: boolean
  organizationId?: string
}

/**
 * Check if user has required permission for resource
 * Enterprise-ready authorization logic
 */
export function hasPermission(
  user: AuthenticatedUser | null,
  resource: string,
  action: string,
  resourceOwnerId?: string
): boolean {
  if (!user) return false
  
  // Admin users have all permissions
  if (user.roles?.includes('admin')) return true
  
  // Resource owner has all permissions on their resources
  if (resourceOwnerId && user.id === resourceOwnerId) return true
  
  // Organization-level permissions
  switch (resource) {
    case 'document':
      return action === 'read' || action === 'export'
    case 'workstream':
      return action === 'read' || action === 'export'
    default:
      return false
  }
}

/**
 * Enterprise audit logging
 * Tracks security-relevant actions
 */
export interface AuditLogEntry {
  userId: string
  action: string
  resource: string
  resourceId?: string
  ip?: string
  userAgent?: string
  timestamp: Date
  success: boolean
  error?: string
  metadata?: Record<string, any>
}

export async function logAuditEvent(entry: AuditLogEntry): Promise<void> {
  try {
    // Handle anonymous user ID
    const userId = entry.userId === 'anonymous' ? null : entry.userId
    
    // Store audit log in database
    await prisma.auditLog.create({
      data: {
        userId,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId,
        ip: entry.ip,
        userAgent: entry.userAgent,
        success: entry.success,
        error: entry.error,
        timestamp: entry.timestamp,
        metadata: entry.metadata ? JSON.parse(JSON.stringify(entry.metadata)) : null
      }
    })
    
    // Alert on critical security events
    const criticalActions = [
      'password_reset_token_mismatch',
      'reset_password_user_not_found',
      'forgot_password_rate_limited',
      'register_rate_limited',
      'reset_password_rate_limited'
    ]
    
    if (criticalActions.includes(entry.action)) {
      console.warn('⚠️ SECURITY ALERT:', {
        action: entry.action,
        ip: entry.ip,
        timestamp: entry.timestamp,
        error: entry.error
      })
      // TODO: Send alert to admin email or monitoring service
    }
    
    // Also log to console in development for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log('🔒 Audit Log:', entry)
    }
  } catch (error) {
    console.error('Failed to log audit event:', error)
    // Don't throw error to avoid breaking the main flow
  }
}

/**
 * Get authentication context for API routes
 * Uses NextAuth session validation
 */
export async function getAuthContext(req?: any): Promise<AuthContext> {
  try {
    // Skip during build time to avoid 'self is not defined' errors
    // Check for build environment indicators
    if (process.env.NEXT_PHASE === 'phase-production-build' || 
        (process.env.NODE_ENV === 'production' && !process.env.VERCEL_ENV && !process.env.NEXT_SERVER)) {
      return {
        user: null,
        isAuthenticated: false
      }
    }
    
    // Import getServerSession at runtime to avoid circular dependencies
    let session = null
    try {
      const { getServerSession } = await import('next-auth')
      session = await getServerSession(authOptions)
    } catch (error: any) {
      // Handle NextAuth errors during build time (e.g., 'self is not defined')
      if (error?.message?.includes('self is not defined') || 
          error?.message?.includes('global is not defined')) {
        console.warn('⚠️ NextAuth build-time compatibility issue, skipping session check')
        return {
          user: null,
          isAuthenticated: false
        }
      }
      throw error
    }
    
    if (!session?.user) {
      return {
        user: null,
        isAuthenticated: false
      }
    }

    // Get full user data from database
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        ownedOrganizations: {
          select: { id: true },
          take: 1
        }
      }
    })

    if (!dbUser) {
      return {
        user: null,
        isAuthenticated: false
      }
    }

    const user: AuthenticatedUser = {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name || '',
      organizationId: dbUser.ownedOrganizations[0]?.id,
      roles: ['user'] // Default role, can be extended with role management
    }

    return {
      user,
      isAuthenticated: true,
      organizationId: user.organizationId
    }
  } catch (error) {
    console.error('Error getting auth context:', error)
    return {
      user: null,
      isAuthenticated: false
    }
  }
}

/**
 * Hash password for credentials provider
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12
  return bcrypt.hash(password, saltRounds)
}

/**
 * Create user with hashed password
 */
export async function createUserWithPassword(email: string, password: string, name?: string) {
  const hashedPassword = await hashPassword(password)
  
  return prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
    },
  })
}