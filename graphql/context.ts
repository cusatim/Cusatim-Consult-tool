import { PrismaClient } from '@prisma/client'
import { getServerSession } from 'next-auth'
import { prisma } from '../lib/prisma'
import { authOptions } from '@/lib/auth'
import { can } from '../lib/permissions'

export interface Context {
  prisma: PrismaClient
  user?: {
    id: string
    email: string
    name?: string | null
    image?: string | null
  }
  // Permission checking utilities
  can: typeof can
}

export async function createContext({ req }: { req: any }): Promise<Context> {
  // Extract session from NextAuth
  const session = await getServerSession(authOptions)
  
  let user: Context['user'] = undefined
  
  if (session?.user) {
    // Get full user data from database
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        image: true
      }
    })
    
    if (dbUser) {
      user = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        image: dbUser.image
      }
    }
  }

  return {
    prisma,
    user,
    can
  }
}