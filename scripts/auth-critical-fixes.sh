#!/bin/bash

# Playbook Builder - Critical Authentication Fixes Script
# Run this to fix the most critical authentication issues

echo "🔧 Applying Critical Authentication Fixes..."
echo "==========================================="

# 1. Generate secure NEXTAUTH_SECRET
echo ""
echo "1. Generating secure NEXTAUTH_SECRET..."
NEW_SECRET=$(openssl rand -hex 32)
echo "   Generated: ${NEW_SECRET:0:10}... (hidden for security)"

# Create backup of .env.local
cp .env.local .env.local.backup
echo "   Backup created: .env.local.backup"

# Update NEXTAUTH_SECRET in .env.local
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  sed -i '' "s/NEXTAUTH_SECRET=.*/NEXTAUTH_SECRET=\"$NEW_SECRET\"/" .env.local
else
  # Linux
  sed -i "s/NEXTAUTH_SECRET=.*/NEXTAUTH_SECRET=\"$NEW_SECRET\"/" .env.local
fi
echo "   ✅ NEXTAUTH_SECRET updated in .env.local"

# 2. Fix session strategy
echo ""
echo "2. Fixing session strategy mismatch..."
cat > lib/auth-fixed.ts << 'EOF'
import { NextAuthOptions } from 'next-auth'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'
import GitHubProvider from 'next-auth/providers/github'
import bcrypt from 'bcryptjs'
import { prisma } from './prisma'

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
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

    // Google OAuth provider (only if configured)
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [
      GoogleProvider({
        clientId: process.env.AUTH_GOOGLE_ID,
        clientSecret: process.env.AUTH_GOOGLE_SECRET,
      })
    ] : []),

    // GitHub OAuth provider (only if configured)
    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET ? [
      GitHubProvider({
        clientId: process.env.AUTH_GITHUB_ID,
        clientSecret: process.env.AUTH_GITHUB_SECRET,
      })
    ] : []),
  ],
  session: {
    strategy: 'database', // FIXED: Changed from 'jwt' to 'database' for proper session storage
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user && user) {
        session.user.id = user.id
      }
      return session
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

// Rest of the file remains the same...
EOF

echo "   ✅ Session strategy fix prepared (review lib/auth-fixed.ts)"

# 3. Create production environment template
echo ""
echo "3. Creating production environment template..."
cat > .env.production.template << 'EOF'
# Playbook Builder - Production Environment Template
# Copy this to .env.production and fill in your values

# Database Configuration (Required)
DATABASE_URL="postgresql://username:password@host/database?sslmode=require"

# NextAuth Configuration (Required) 
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="" # Generate with: openssl rand -hex 32

# OAuth Providers (Optional - remove if not using)
# Google OAuth
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""

# GitHub OAuth  
AUTH_GITHUB_ID=""
AUTH_GITHUB_SECRET=""

# GraphQL Configuration
GRAPHQL_ENDPOINT="/api/graphql"
NEXT_PUBLIC_GRAPHQL_ENDPOINT="/api/graphql"

# Storage Configuration (if using)
CLOUDFLARE_R2_ACCOUNT_ID=""
CLOUDFLARE_R2_ACCESS_KEY_ID=""
CLOUDFLARE_R2_SECRET_ACCESS_KEY=""
CLOUDFLARE_R2_BUCKET_NAME=""
CLOUDFLARE_R2_PUBLIC_DOMAIN=""
EOF

echo "   ✅ Production template created: .env.production.template"

# 4. Test authentication configuration
echo ""
echo "4. Running authentication verification..."
npx tsx test-auth.ts 2>&1 | grep -E "✅|❌|⚠️|READY|NOT READY"

echo ""
echo "==========================================="
echo "✅ Critical fixes applied!"
echo ""
echo "Next Steps:"
echo "1. Review the session strategy fix in lib/auth-fixed.ts"
echo "2. If it looks good, replace lib/auth.ts with lib/auth-fixed.ts"
echo "3. For OAuth login, add real credentials to .env.local"
echo "4. Test authentication flow with: npm run dev"
echo "5. For production, use .env.production.template as guide"
echo ""
echo "⚠️  IMPORTANT: Your NEXTAUTH_SECRET has been changed."
echo "   If you had active sessions, they will be invalidated."