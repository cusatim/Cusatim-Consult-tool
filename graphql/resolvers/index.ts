import { DateTimeResolver, JSONResolver } from 'graphql-scalars'
import { Context } from '../context'
import { documentResolvers } from './document'
import { workstreamResolvers } from './workstream'
import { userResolvers } from './user'
import { organizationResolvers } from './organization'
import { aiQueryResolvers, aiMutationResolvers, aiSubscriptionResolvers } from './ai-resolvers'
import { ExportApi, ExportFormat } from '../../features/export/api/ExportApi'
import { hasPermission, logAuditEvent } from '../../lib/auth'
import { rateLimitMiddleware, exportRateLimiter } from '../../lib/rate-limiter'

export const resolvers = {
  // Custom Scalars
  DateTime: DateTimeResolver,
  JSON: JSONResolver,

  // Union Types
  SearchResult: {
    __resolveType(obj: any) {
      if (obj.type) {
        return 'Document'
      }
      if (obj.steps) {
        return 'Workstream'
      }
      return null
    },
  },

  // Queries
  Query: {
    // User queries
    me: async (parent: any, args: any, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      return context.user
    },

    user: async (parent: any, { id }: { id: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      return await context.prisma.user.findUnique({
        where: { id }
      })
    },

    // Document queries
    ...documentResolvers.Query,

    // Workstream queries  
    ...workstreamResolvers.Query,

    // Organization queries
    ...organizationResolvers.Query,

    // AI queries
    ...aiQueryResolvers,

    // Search
    searchContent: async (parent: any, { query, types }: { query: string, types?: string[] }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const results = []
      
      // Search documents
      if (!types || types.includes('PLAYBOOK') || types.includes('POLICY') || types.includes('STRATEGY')) {
        const documents = await context.prisma.document.findMany({
          where: {
            deletedAt: null,
            OR: [
              { ownerId: context.user.id },
              { collaborations: { some: { userId: context.user.id } } }
            ],
            AND: [
              {
                OR: [
                  { title: { contains: query, mode: 'insensitive' } },
                  { content: { path: ['text'], string_contains: query } }
                ]
              },
              ...(types ? [{ type: { in: types } }] : [])
            ]
          },
          include: {
            owner: true,
            collaborations: { include: { user: true } },
            organization: true
          }
        })
        results.push(...documents)
      }

      // Search workstreams
      if (!types || types.includes('WORKSTREAM')) {
        const workstreams = await context.prisma.workstream.findMany({
          where: {
            ownerId: context.user.id,
            OR: [
              { title: { contains: query, mode: 'insensitive' } },
              { description: { contains: query, mode: 'insensitive' } }
            ]
          },
          include: {
            owner: true,
            organization: true
          }
        })
        results.push(...workstreams)
      }

      return results
    }
  },

  // Mutations
  Mutation: {
    // Profile management mutations
    ...userResolvers.Mutation,

    // Document mutations
    ...documentResolvers.Mutation,

    // Workstream mutations
    ...workstreamResolvers.Mutation,

    // Organization mutations
    ...organizationResolvers.Mutation,

    // AI mutations
    ...aiMutationResolvers,

    // Export operations
    exportDocument: async (parent: any, { id, format }: { id: string, format: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      // Rate limiting check
      const rateLimitResult = await rateLimitMiddleware(
        context.user.id,
        'export',
        exportRateLimiter
      );
      
      if (!rateLimitResult.success) {
        await logAuditEvent({
          userId: context.user.id,
          action: 'EXPORT_RATE_LIMITED',
          resource: 'document',
          resourceId: id,
          timestamp: new Date(),
          success: false,
          error: rateLimitResult.error
        });
        throw new Error(rateLimitResult.error);
      }

      const document = await context.prisma.document.findFirst({
        where: {
          id,
          OR: [
            { ownerId: context.user.id },
            { collaborations: { some: { userId: context.user.id } } }
          ]
        }
      });

      if (!document) {
        await logAuditEvent({
          userId: context.user.id,
          action: 'EXPORT_DENIED',
          resource: 'document',
          resourceId: id,
          timestamp: new Date(),
          success: false,
          error: 'Document not found or access denied'
        });
        throw new Error('Document not found or access denied');
      }

      // Check export permission
      if (!hasPermission(context.user, 'document', 'export', document.ownerId)) {
        await logAuditEvent({
          userId: context.user.id,
          action: 'EXPORT_PERMISSION_DENIED',
          resource: 'document',
          resourceId: id,
          timestamp: new Date(),
          success: false,
          error: 'Insufficient permissions'
        });
        throw new Error('Insufficient permissions to export this document');
      }

      try {
        const exportResult = await ExportApi.exportDocument(document, format as ExportFormat);
        
        // Log successful export
        await logAuditEvent({
          userId: context.user.id,
          action: 'EXPORT_SUCCESS',
          resource: 'document',
          resourceId: id,
          timestamp: new Date(),
          success: true
        });
        
        return exportResult;
      } catch (error) {
        await logAuditEvent({
          userId: context.user.id,
          action: 'EXPORT_ERROR',
          resource: 'document',
          resourceId: id,
          timestamp: new Date(),
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        console.error('Error exporting document:', error);
        throw new Error('Failed to export document');
      }
    },

    exportWorkstream: async (parent: any, { id, format }: { id: string, format: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const workstream = await context.prisma.workstream.findFirst({
        where: {
          id,
          ownerId: context.user.id
        }
      });

      if (!workstream) {
        throw new Error('Workstream not found or access denied');
      }

      try {
        const exportResult = await ExportApi.exportWorkstream(workstream, format as ExportFormat);
        return exportResult;
      } catch (error) {
        console.error('Error exporting workstream:', error);
        throw new Error('Failed to export workstream');
      }
    }
  },

  // Subscriptions
  Subscription: {
    documentUpdated: {
      // TODO: Implement real-time subscriptions
      subscribe: () => {
        throw new Error('Subscriptions not implemented yet')
      }
    },
    
    collaborationAdded: {
      subscribe: () => {
        throw new Error('Subscriptions not implemented yet')
      }
    },

    workstreamUpdated: {
      subscribe: () => {
        throw new Error('Subscriptions not implemented yet')
      }
    },

    // AI subscriptions
    ...aiSubscriptionResolvers
  },

  // Type resolvers
  User: userResolvers.User,
  Document: documentResolvers.Document,
  Workstream: workstreamResolvers.Workstream,
  Organization: organizationResolvers.Organization,
}