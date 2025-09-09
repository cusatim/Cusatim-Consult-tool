import { GraphQLError } from 'graphql'
import { Context } from '../context'
import { DocPermission, OrgRole } from '@prisma/client'

// Authentication middleware - requires user to be signed in
export function requireAuth(context: Context) {
  if (!context.user) {
    throw new GraphQLError('Authentication required', {
      extensions: {
        code: 'UNAUTHENTICATED',
        http: { status: 401 }
      }
    })
  }
  return context.user
}

// Authorization middleware for documents
export async function requireDocumentPermission(
  context: Context,
  documentId: string,
  permission: DocPermission = DocPermission.VIEWER
) {
  const user = requireAuth(context)
  
  const hasPermission = await context.can.viewDocument(user.id, documentId)
  
  if (!hasPermission) {
    throw new GraphQLError('Insufficient permissions to access this document', {
      extensions: {
        code: 'FORBIDDEN',
        http: { status: 403 }
      }
    })
  }
  
  return user
}

// Authorization middleware for organizations
export async function requireOrganizationPermission(
  context: Context,
  organizationId: string,
  role: OrgRole = OrgRole.MEMBER
) {
  const user = requireAuth(context)
  
  const hasPermission = await context.can.viewOrganization(user.id, organizationId)
  
  if (!hasPermission) {
    throw new GraphQLError('Insufficient permissions to access this organization', {
      extensions: {
        code: 'FORBIDDEN',
        http: { status: 403 }
      }
    })
  }
  
  return user
}

// Resource ownership middleware
export async function requireResourceOwnership(
  context: Context,
  resourceOwnerId: string,
  resourceType: string = 'resource'
) {
  const user = requireAuth(context)
  
  if (user.id !== resourceOwnerId) {
    throw new GraphQLError(`You can only access your own ${resourceType}`, {
      extensions: {
        code: 'FORBIDDEN',
        http: { status: 403 }
      }
    })
  }
  
  return user
}

// Admin role middleware
export async function requireAdmin(context: Context) {
  const user = requireAuth(context)
  
  // Check if user is admin in any organization or has specific admin flag
  const isAdmin = await context.prisma.organizationMember.findFirst({
    where: {
      userId: user.id,
      role: {
        in: [OrgRole.OWNER, OrgRole.ADMIN]
      }
    }
  })
  
  if (!isAdmin) {
    throw new GraphQLError('Admin privileges required', {
      extensions: {
        code: 'FORBIDDEN',
        http: { status: 403 }
      }
    })
  }
  
  return user
}

// Rate limiting helper
export function checkRateLimit(context: Context, operation: string) {
  // This would integrate with the rate limiter
  // For now, we'll rely on the API-level rate limiting
  return true
}

// Input validation helper
export function validateInput<T>(input: unknown, schema: any): T {
  try {
    return schema.parse(input)
  } catch (error) {
    throw new GraphQLError('Invalid input provided', {
      extensions: {
        code: 'BAD_USER_INPUT',
        http: { status: 400 },
        validationErrors: error instanceof Error ? error.message : 'Validation failed'
      }
    })
  }
}

// Helper to check specific document permissions
export async function hasDocumentPermission(
  context: Context,
  documentId: string,
  permission: 'view' | 'edit' | 'comment' | 'manage'
): Promise<boolean> {
  if (!context.user) return false
  
  const userId = context.user.id
  
  switch (permission) {
    case 'view':
      return await context.can.viewDocument(userId, documentId)
    case 'edit':
      return await context.can.editDocument(userId, documentId)
    case 'comment':
      return await context.can.commentOnDocument(userId, documentId)
    case 'manage':
      return await context.can.manageDocument(userId, documentId)
    default:
      return false
  }
}

// Helper to check organization permissions
export async function hasOrganizationPermission(
  context: Context,
  organizationId: string,
  permission: 'view' | 'manage' | 'own'
): Promise<boolean> {
  if (!context.user) return false
  
  const userId = context.user.id
  
  switch (permission) {
    case 'view':
      return await context.can.viewOrganization(userId, organizationId)
    case 'manage':
      return await context.can.manageOrganization(userId, organizationId)
    case 'own':
      return await context.can.ownOrganization(userId, organizationId)
    default:
      return false
  }
}

// Decorator function to add auth to resolvers
export function withAuth<T extends any[], R>(
  resolver: (parent: any, args: any, context: Context, info: any) => R
) {
  return async (parent: any, args: any, context: Context, info: any): Promise<R> => {
    requireAuth(context)
    return resolver(parent, args, context, info)
  }
}

// Decorator for document permission checking
export function withDocumentPermission<T extends any[], R>(
  resolver: (parent: any, args: any, context: Context, info: any) => R,
  permission: DocPermission = DocPermission.VIEWER
) {
  return async (parent: any, args: any, context: Context, info: any): Promise<R> => {
    const documentId = args.id || args.documentId || parent?.id
    if (!documentId) {
      throw new GraphQLError('Document ID is required')
    }
    
    await requireDocumentPermission(context, documentId, permission)
    return resolver(parent, args, context, info)
  }
}