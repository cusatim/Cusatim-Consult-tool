import { Context } from '../context'

export const organizationResolvers = {
  Query: {
    organizations: async (parent: any, args: any, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      // Get organizations where user is owner or member
      const memberships = await context.prisma.organizationMember.findMany({
        where: { userId: context.user.id },
        include: { organization: { include: { owner: true } } }
      })
      
      const ownedOrgs = await context.prisma.organization.findMany({
        where: { ownerId: context.user.id },
        include: { owner: true }
      })
      
      const memberOrgs = memberships.map(m => m.organization)
      const allOrgs = [...ownedOrgs, ...memberOrgs]
      
      // Remove duplicates
      const uniqueOrgs = allOrgs.filter((org, index, self) => 
        index === self.findIndex(o => o.id === org.id)
      )
      
      return uniqueOrgs
    },
    
    organization: async (parent: any, { id }: { id: string }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const organization = await context.prisma.organization.findFirst({
        where: {
          id,
          OR: [
            { ownerId: context.user.id },
            { members: { some: { userId: context.user.id } } }
          ]
        },
        include: {
          owner: true,
          members: { include: { user: true } }
        }
      })
      
      if (!organization) throw new Error('Organization not found or access denied')
      return organization
    }
  },

  Mutation: {
    createOrganization: async (parent: any, { input }: { input: any }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      return await context.prisma.organization.create({
        data: {
          name: input.name,
          ownerId: context.user.id
        },
        include: {
          owner: true,
          members: { include: { user: true } }
        }
      })
    }
  },

  Organization: {
    members: async (parent: any, args: any, context: Context) => {
      const memberships = await context.prisma.organizationMember.findMany({
        where: { organizationId: parent.id },
        include: { user: true }
      })
      return memberships.map(m => m.user)
    },

    documents: async (parent: any, args: any, context: Context) => {
      return await context.prisma.document.findMany({
        where: {
          organizationId: parent.id,
          deletedAt: null
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true
        },
        orderBy: { updatedAt: 'desc' }
      })
    }
  }
}