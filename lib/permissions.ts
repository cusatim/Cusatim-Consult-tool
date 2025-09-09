import { prisma } from './prisma'
import { OrgRole, DocPermission } from '@prisma/client'

export interface PermissionContext {
  userId: string
  organizationId?: string
  documentId?: string
}

// Organization permission checking
export async function checkOrganizationPermission(
  userId: string,
  organizationId: string,
  requiredRole: OrgRole = OrgRole.MEMBER
): Promise<boolean> {
  try {
    const membership = await prisma.organizationMember.findFirst({
      where: {
        userId,
        organizationId
      }
    })
    
    if (!membership) return false
    
    const roleHierarchy: Record<OrgRole, number> = {
      [OrgRole.OWNER]: 3,
      [OrgRole.ADMIN]: 2,
      [OrgRole.MEMBER]: 1
    }
    
    return roleHierarchy[membership.role] >= roleHierarchy[requiredRole]
  } catch (error) {
    console.error('Error checking organization permission:', error)
    return false
  }
}

// Document permission checking
export async function checkDocumentPermission(
  userId: string,
  documentId: string,
  requiredPermission: DocPermission = DocPermission.VIEWER
): Promise<boolean> {
  try {
    // First check if user is document owner
    const document = await prisma.document.findFirst({
      where: {
        id: documentId,
        ownerId: userId
      }
    })
    
    if (document) return true
    
    // Check explicit document permissions
    const permission = await prisma.documentPermission.findFirst({
      where: {
        userId,
        documentId
      }
    })
    
    if (permission) {
      const permissionHierarchy: Record<DocPermission, number> = {
        [DocPermission.OWNER]: 4,
        [DocPermission.EDITOR]: 3,
        [DocPermission.COMMENTER]: 2,
        [DocPermission.VIEWER]: 1
      }
      
      return permissionHierarchy[permission.permission] >= permissionHierarchy[requiredPermission]
    }
    
    // Check organization-level access
    const documentWithOrg = await prisma.document.findUnique({
      where: { id: documentId },
      select: { organizationId: true }
    })
    
    if (documentWithOrg?.organizationId) {
      return await checkOrganizationPermission(userId, documentWithOrg.organizationId, OrgRole.MEMBER)
    }
    
    return false
  } catch (error) {
    console.error('Error checking document permission:', error)
    return false
  }
}

// Grant document permission
export async function grantDocumentPermission(
  granterId: string,
  userId: string,
  documentId: string,
  permission: DocPermission
): Promise<boolean> {
  try {
    // Check if granter has permission to grant access (must be owner or have OWNER permission)
    const canGrant = await checkDocumentPermission(granterId, documentId, DocPermission.OWNER)
    if (!canGrant) return false
    
    // Create or update permission
    await prisma.documentPermission.upsert({
      where: {
        userId_documentId: {
          userId,
          documentId
        }
      },
      update: {
        permission,
        grantedBy: granterId,
        grantedAt: new Date()
      },
      create: {
        userId,
        documentId,
        permission,
        grantedBy: granterId
      }
    })
    
    return true
  } catch (error) {
    console.error('Error granting document permission:', error)
    return false
  }
}

// Revoke document permission
export async function revokeDocumentPermission(
  revokerId: string,
  userId: string,
  documentId: string
): Promise<boolean> {
  try {
    // Check if revoker has permission to revoke access
    const canRevoke = await checkDocumentPermission(revokerId, documentId, DocPermission.OWNER)
    if (!canRevoke) return false
    
    await prisma.documentPermission.delete({
      where: {
        userId_documentId: {
          userId,
          documentId
        }
      }
    })
    
    return true
  } catch (error) {
    console.error('Error revoking document permission:', error)
    return false
  }
}

// Get user's accessible documents
export async function getUserAccessibleDocuments(userId: string) {
  try {
    const documents = await prisma.document.findMany({
      where: {
        OR: [
          // Owned documents
          { ownerId: userId },
          // Documents with explicit permissions
          {
            permissions: {
              some: {
                userId
              }
            }
          },
          // Documents in organizations the user is a member of
          {
            organization: {
              members: {
                some: {
                  userId
                }
              }
            }
          }
        ]
      },
      include: {
        owner: {
          select: { id: true, name: true, email: true }
        },
        organization: {
          select: { id: true, name: true }
        },
        permissions: {
          where: { userId },
          select: { permission: true }
        }
      }
    })
    
    return documents
  } catch (error) {
    console.error('Error getting user accessible documents:', error)
    return []
  }
}

// Get document collaborators
export async function getDocumentCollaborators(documentId: string, requesterId: string) {
  try {
    // Check if requester can view document
    const canView = await checkDocumentPermission(requesterId, documentId, DocPermission.VIEWER)
    if (!canView) return []
    
    const permissions = await prisma.documentPermission.findMany({
      where: { documentId },
      include: {
        user: {
          select: { id: true, name: true, email: true, image: true }
        }
      }
    })
    
    // Also include the document owner
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        owner: {
          select: { id: true, name: true, email: true, image: true }
        }
      }
    })
    
    const collaborators = permissions.map(p => ({
      user: p.user,
      permission: p.permission,
      grantedAt: p.grantedAt
    }))
    
    if (document?.owner) {
      collaborators.unshift({
        user: document.owner,
        permission: DocPermission.OWNER,
        grantedAt: document.createdAt
      })
    }
    
    return collaborators
  } catch (error) {
    console.error('Error getting document collaborators:', error)
    return []
  }
}

// Check if user can perform specific actions
export const can = {
  // Document actions
  viewDocument: (userId: string, documentId: string) => 
    checkDocumentPermission(userId, documentId, DocPermission.VIEWER),
  
  editDocument: (userId: string, documentId: string) => 
    checkDocumentPermission(userId, documentId, DocPermission.EDITOR),
  
  commentOnDocument: (userId: string, documentId: string) => 
    checkDocumentPermission(userId, documentId, DocPermission.COMMENTER),
  
  manageDocument: (userId: string, documentId: string) => 
    checkDocumentPermission(userId, documentId, DocPermission.OWNER),
  
  shareDocument: (userId: string, documentId: string) => 
    checkDocumentPermission(userId, documentId, DocPermission.OWNER),
  
  // Organization actions
  viewOrganization: (userId: string, organizationId: string) => 
    checkOrganizationPermission(userId, organizationId, OrgRole.MEMBER),
  
  manageOrganization: (userId: string, organizationId: string) => 
    checkOrganizationPermission(userId, organizationId, OrgRole.ADMIN),
  
  ownOrganization: (userId: string, organizationId: string) => 
    checkOrganizationPermission(userId, organizationId, OrgRole.OWNER),
}