// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth'

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'