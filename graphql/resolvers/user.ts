import { Context } from '../context'
import bcrypt from 'bcryptjs'
import { logAuditEvent } from '../../lib/auth'
import { sanitizeInput, UserValidation } from '../../lib/validation'

export const userResolvers = {
  User: {
    organizations: async (parent: any, args: any, context: Context) => {
      const memberships = await context.prisma.organizationMember.findMany({
        where: { userId: parent.id },
        include: { organization: true }
      })
      return memberships.map(m => m.organization)
    },

    documents: async (parent: any, args: any, context: Context) => {
      return await context.prisma.document.findMany({
        where: {
          deletedAt: null,
          OR: [
            { ownerId: parent.id },
            { collaborations: { some: { userId: parent.id } } }
          ]
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true
        },
        orderBy: { updatedAt: 'desc' }
      })
    }
  },

  Mutation: {
    updateProfile: async (parent: any, { input }: { input: any }, context: Context) => {
      if (!context.user) {
        throw new Error('Authentication required')
      }

      try {
        // Validate and sanitize input using Zod schema
        const validatedInput = sanitizeInput(UserValidation.update, {
          id: context.user.id,
          ...input
        })
        
        const { name, email, image } = validatedInput

        // Check if email already exists for another user
        if (email && email !== context.user.email) {
          const existingUser = await context.prisma.user.findUnique({
            where: { email }
          })
          
          if (existingUser && existingUser.id !== context.user.id) {
            return {
              success: false,
              message: 'Email address is already in use',
              user: null
            }
          }
        }

        // Update user profile
        const updatedUser = await context.prisma.user.update({
          where: { id: context.user.id },
          data: {
            ...(name && { name }),
            ...(email && { email }),
            ...(image && { image })
          }
        })

        // Log successful profile update
        await logAuditEvent({
          userId: context.user.id,
          action: 'PROFILE_UPDATED',
          resource: 'user',
          resourceId: context.user.id,
          timestamp: new Date(),
          success: true,
          metadata: {
            updatedFields: Object.keys(input)
          }
        })

        return {
          success: true,
          message: 'Profile updated successfully',
          user: updatedUser
        }
      } catch (error) {
        // Log failed profile update
        await logAuditEvent({
          userId: context.user?.id,
          action: 'PROFILE_UPDATE_FAILED',
          resource: 'user',
          resourceId: context.user?.id,
          timestamp: new Date(),
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })

        console.error('Profile update error:', error)
        return {
          success: false,
          message: 'Failed to update profile',
          user: null
        }
      }
    },

    changePassword: async (parent: any, { input }: { input: any }, context: Context) => {
      if (!context.user) {
        throw new Error('Authentication required')
      }

      try {
        // Validate input using Zod schema
        const validatedInput = sanitizeInput(UserValidation.changePassword, input)
        const { currentPassword, newPassword } = validatedInput

        // Get current user with password
        const user = await context.prisma.user.findUnique({
          where: { id: context.user.id }
        })

        if (!user || !user.password) {
          return {
            success: false,
            message: 'User account not found or not configured for password authentication'
          }
        }

        // Verify current password
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password)
        if (!isCurrentPasswordValid) {
          // Log failed password change attempt
          await logAuditEvent({
            userId: context.user.id,
            action: 'PASSWORD_CHANGE_FAILED',
            resource: 'user',
            resourceId: context.user.id,
            timestamp: new Date(),
            success: false,
            error: 'Invalid current password'
          })

          return {
            success: false,
            message: 'Current password is incorrect'
          }
        }

        // Validate new password
        if (newPassword.length < 8) {
          return {
            success: false,
            message: 'New password must be at least 8 characters long'
          }
        }

        // Hash new password
        const hashedNewPassword = await bcrypt.hash(newPassword, 12)

        // Update password
        await context.prisma.user.update({
          where: { id: context.user.id },
          data: { password: hashedNewPassword }
        })

        // Log successful password change
        await logAuditEvent({
          userId: context.user.id,
          action: 'PASSWORD_CHANGED',
          resource: 'user',
          resourceId: context.user.id,
          timestamp: new Date(),
          success: true
        })

        return {
          success: true,
          message: 'Password changed successfully'
        }
      } catch (error) {
        // Log failed password change
        await logAuditEvent({
          userId: context.user?.id,
          action: 'PASSWORD_CHANGE_ERROR',
          resource: 'user',
          resourceId: context.user?.id,
          timestamp: new Date(),
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })

        console.error('Password change error:', error)
        return {
          success: false,
          message: 'Failed to change password'
        }
      }
    }
  }
}