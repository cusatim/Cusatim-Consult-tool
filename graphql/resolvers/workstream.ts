import { Context } from '../context'
import { ExportApi, ExportFormat } from '../../features/export/api/ExportApi'
import { requireAuth } from '../middleware/auth'

export const workstreamResolvers = {
  Query: {
    workstreams: async (parent: any, { filter }: { filter?: any }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      return await context.prisma.workstream.findMany({
        where: {
          ownerId: context.user.id,
          ...(filter?.status && { status: { in: filter.status } }),
          ...(filter?.organizationId && { organizationId: filter.organizationId }),
          ...(filter?.tags && { tags: { hasSome: filter.tags } }),
          ...(filter?.search && {
            OR: [
              { title: { contains: filter.search, mode: 'insensitive' } },
              { description: { contains: filter.search, mode: 'insensitive' } }
            ]
          })
        },
        include: {
          owner: true,
          organization: true
        },
        orderBy: { updatedAt: 'desc' }
      })
    },
    
    workstream: async (parent: any, { id }: { id: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const workstream = await context.prisma.workstream.findFirst({
        where: {
          id,
          ownerId: context.user.id
        },
        include: {
          owner: true,
          organization: true
        }
      })
      
      if (!workstream) throw new Error('Workstream not found or access denied')
      return workstream
    }
  },

  Mutation: {
    createWorkstream: async (parent: any, { input }: { input: any }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      return await context.prisma.workstream.create({
        data: {
          title: input.title,
          description: input.description,
          steps: input.steps || [],
          ownerId: context.user.id,
          organizationId: input.organizationId,
          tags: input.tags || []
        },
        include: {
          owner: true,
          organization: true
        }
      })
    },
    
    updateWorkstream: async (parent: any, { id, input }: { id: string, input: any }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      // Check permissions
      const existingWorkstream = await context.prisma.workstream.findFirst({
        where: {
          id,
          ownerId: context.user.id
        }
      })
      
      if (!existingWorkstream) throw new Error('Workstream not found or insufficient permissions')
      
      return await context.prisma.workstream.update({
        where: { id },
        data: {
          ...(input.title && { title: input.title }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.status && { status: input.status }),
          ...(input.steps && { steps: input.steps }),
          ...(input.tags && { tags: input.tags }),
        },
        include: {
          owner: true,
          organization: true
        }
      })
    },

    deleteWorkstream: async (parent: any, { id }: { id: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const workstream = await context.prisma.workstream.findFirst({
        where: {
          id,
          ownerId: context.user.id
        }
      })
      
      if (!workstream) throw new Error('Workstream not found or insufficient permissions')
      
      await context.prisma.workstream.delete({
        where: { id }
      })
      
      return true
    },

    exportWorkstream: async (
      parent: any, 
      { id, format }: { id: string, format: ExportFormat }, 
      context: Context
    ) => {
      // Require authentication
      const user = requireAuth(context)
      
      // Get the workstream (only owner can export for now)
      const workstream = await context.prisma.workstream.findFirst({
        where: {
          id,
          ownerId: user.id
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
      
      if (!workstream) {
        throw new Error('Workstream not found or access denied')
      }
      
      // Use the ExportApi with real user authentication
      const exportResult = await ExportApi.exportWorkstream(workstream, format, user.id)
      
      return {
        fileUrl: exportResult.fileUrl,
        filename: exportResult.filename,
        format: exportResult.format,
        expiresAt: exportResult.expiresAt.toISOString()
      }
    }
  },

  Workstream: {
    // Parse steps JSON into WorkstreamStep objects
    steps: (parent: any) => {
      if (Array.isArray(parent.steps)) {
        return parent.steps.map((step: any, index: number) => ({
          id: step.id || `step_${index}`,
          title: step.title || '',
          description: step.description || '',
          status: step.status || 'PENDING',
          assignee: step.assignee || null,
          dueDate: step.dueDate || null,
          dependencies: step.dependencies || [],
          resources: step.resources || []
        }))
      }
      return []
    },

    collaborators: async (parent: any, args: any, context: Context) => {
      // For now, workstreams only have owner - no collaboration model yet
      return [parent.owner]
    }
  }
}