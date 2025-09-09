import { Context } from '../context'
import { ExportApi, ExportFormat } from '../../features/export/api/ExportApi'
import { requireDocumentPermission } from '../middleware/auth'
import { DocPermission } from '@prisma/client'

export const documentResolvers = {
  Query: {
    documents: async (parent: any, { filter }: { filter?: any }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      return await context.prisma.document.findMany({
        where: {
          deletedAt: null,
          OR: [
            { ownerId: context.user.id },
            {
              collaborations: {
                some: { userId: context.user.id }
              }
            }
          ],
          ...(filter?.status && { status: { in: filter.status } }),
          ...(filter?.type && { type: { in: filter.type } }),
          ...(filter?.organizationId && { organizationId: filter.organizationId }),
          ...(filter?.tags && { tags: { hasSome: filter.tags } }),
          ...(filter?.search && {
            OR: [
              { title: { contains: filter.search, mode: 'insensitive' } },
              { content: { path: ['text'], string_contains: filter.search } }
            ]
          })
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true,
          versions: {
            orderBy: { version: 'desc' },
            take: 5,
            include: { creator: true }
          }
        },
        orderBy: { updatedAt: 'desc' }
      })
    },
    
    document: async (parent: any, { id }: { id: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const document = await context.prisma.document.findFirst({
        where: {
          id,
          deletedAt: null,
          OR: [
            { ownerId: context.user.id },
            {
              collaborations: {
                some: { userId: context.user.id }
              }
            }
          ]
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true,
          versions: {
            orderBy: { version: 'desc' },
            include: { creator: true }
          }
        }
      })
      
      if (!document) throw new Error('Document not found or access denied')
      return document
    }
  },

  Mutation: {
    createDocument: async (parent: any, { input }: { input: any }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      return await context.prisma.document.create({
        data: {
          title: input.title,
          type: input.type,
          content: input.content || {},
          ownerId: context.user.id,
          organizationId: input.organizationId,
          tags: input.tags || []
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true,
          versions: { include: { creator: true } }
        }
      })
    },
    
    updateDocument: async (parent: any, { id, input }: { id: string, input: any }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      // Check permissions
      const existingDoc = await context.prisma.document.findFirst({
        where: {
          id,
          OR: [
            { ownerId: context.user.id },
            {
              collaborations: {
                some: { 
                  userId: context.user.id,
                  role: { in: ['OWNER', 'EDITOR'] }
                }
              }
            }
          ]
        }
      })
      
      if (!existingDoc) throw new Error('Document not found or insufficient permissions')

      // Create version if content is being updated
      if (input.content) {
        const latestVersion = await context.prisma.documentVersion.findFirst({
          where: { documentId: id },
          orderBy: { version: 'desc' }
        })

        await context.prisma.documentVersion.create({
          data: {
            documentId: id,
            version: (latestVersion?.version || 0) + 1,
            content: input.content,
            createdBy: context.user.id,
            changes: `Updated by ${context.user.name || context.user.email}`
          }
        })
      }
      
      return await context.prisma.document.update({
        where: { id },
        data: {
          ...(input.title && { title: input.title }),
          ...(input.content && { content: input.content }),
          ...(input.status && { status: input.status }),
          ...(input.tags && { tags: input.tags }),
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true,
          versions: { 
            orderBy: { version: 'desc' },
            include: { creator: true }
          }
        }
      })
    },

    deleteDocument: async (parent: any, { id }: { id: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const document = await context.prisma.document.findFirst({
        where: {
          id,
          ownerId: context.user.id // Only owner can delete
        }
      })
      
      if (!document) throw new Error('Document not found or insufficient permissions')
      
      // Soft delete
      await context.prisma.document.update({
        where: { id },
        data: { deletedAt: new Date() }
      })
      
      return true
    },

    duplicateDocument: async (parent: any, { id }: { id: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const original = await context.prisma.document.findFirst({
        where: {
          id,
          deletedAt: null,
          OR: [
            { ownerId: context.user.id },
            { collaborations: { some: { userId: context.user.id } } }
          ]
        }
      })
      
      if (!original) throw new Error('Document not found or access denied')
      
      return await context.prisma.document.create({
        data: {
          title: `${original.title} (Copy)`,
          type: original.type,
          content: original.content,
          ownerId: context.user.id,
          organizationId: original.organizationId,
          tags: original.tags,
          status: 'DRAFT'
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true,
          versions: { include: { creator: true } }
        }
      })
    },

    addCollaborator: async (parent: any, { documentId, userId, role }: { documentId: string, userId: string, role: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      // Check if user owns the document
      const document = await context.prisma.document.findFirst({
        where: {
          id: documentId,
          ownerId: context.user.id
        }
      })
      
      if (!document) throw new Error('Document not found or insufficient permissions')
      
      await context.prisma.collaboration.create({
        data: {
          userId,
          documentId,
          role: role as any
        }
      })
      
      return true
    },

    removeCollaborator: async (parent: any, { documentId, userId }: { documentId: string, userId: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      // Check if user owns the document
      const document = await context.prisma.document.findFirst({
        where: {
          id: documentId,
          ownerId: context.user.id
        }
      })
      
      if (!document) throw new Error('Document not found or insufficient permissions')
      
      await context.prisma.collaboration.deleteMany({
        where: {
          userId,
          documentId
        }
      })
      
      return true
    },

    exportDocument: async (
      parent: any, 
      { id, format }: { id: string, format: ExportFormat }, 
      context: Context
    ) => {
      // Require authentication and document view permission
      const user = await requireDocumentPermission(context, id, DocPermission.VIEWER)
      
      // Get the document with necessary data
      const document = await context.prisma.document.findFirst({
        where: {
          id,
          deletedAt: null,
          OR: [
            { ownerId: user.id },
            { permissions: { some: { userId: user.id } } },
            { collaborations: { some: { userId: user.id } } }
          ]
        },
        include: {
          owner: {
            select: { name: true, email: true }
          },
          organization: {
            select: { name: true }
          }
        }
      })
      
      if (!document) {
        throw new Error('Document not found or access denied')
      }
      
      // Use the ExportApi with real user authentication
      const exportResult = await ExportApi.exportDocument(document, format, user.id)
      
      return {
        fileUrl: exportResult.fileUrl,
        filename: exportResult.filename,
        format: exportResult.format,
        expiresAt: exportResult.expiresAt.toISOString()
      }
    }
  },

  Document: {
    collaborators: async (parent: any, args: any, context: Context) => {
      const collaborations = await context.prisma.collaboration.findMany({
        where: { documentId: parent.id },
        include: { user: true }
      })
      return collaborations.map(c => c.user)
    },

    versions: async (parent: any, args: any, context: Context) => {
      return await context.prisma.documentVersion.findMany({
        where: { documentId: parent.id },
        orderBy: { version: 'desc' },
        include: { creator: true }
      })
    }
  }
}