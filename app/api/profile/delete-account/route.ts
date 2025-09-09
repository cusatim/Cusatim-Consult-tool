// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, logAuditEvent } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(req: NextRequest) {
  try {
    // Check authentication
    const auth = await getAuthContext()
    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const userId = auth.user.id

    // Log the account deletion attempt
    await logAuditEvent({
      userId,
      action: 'account_deletion_attempted',
      resource: 'user',
      resourceId: userId,
      ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
      timestamp: new Date(),
      success: false // Will update to true if successful
    })

    // Start a transaction to delete all user data
    await prisma.$transaction(async (tx) => {
      // Delete user's documents (this will cascade to versions and collaborations)
      await tx.document.deleteMany({
        where: { ownerId: userId }
      })

      // Delete user's workstreams
      await tx.workstream.deleteMany({
        where: { ownerId: userId }
      })

      // Delete user's organizations (this will cascade to members)
      await tx.organization.deleteMany({
        where: { ownerId: userId }
      })

      // Delete user's organization memberships
      await tx.organizationMember.deleteMany({
        where: { userId }
      })

      // Delete user's collaborations on other documents
      await tx.collaboration.deleteMany({
        where: { userId }
      })

      // Delete user's document permissions
      await tx.documentPermission.deleteMany({
        where: { userId }
      })

      // Delete NextAuth sessions and accounts
      await tx.session.deleteMany({
        where: { userId }
      })

      await tx.account.deleteMany({
        where: { userId }
      })

      // Delete audit logs for this user (optional - you might want to keep these)
      await tx.auditLog.deleteMany({
        where: { userId }
      })

      // Finally, delete the user
      await tx.user.delete({
        where: { id: userId }
      })
    })

    // Log successful account deletion
    await logAuditEvent({
      userId,
      action: 'account_deleted',
      resource: 'user',
      resourceId: userId,
      ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
      timestamp: new Date(),
      success: true
    })

    return NextResponse.json({
      success: true,
      message: 'Account successfully deleted'
    })

  } catch (error) {
    console.error('Account deletion error:', error)

    // Log the failed deletion attempt
    try {
      const auth = await getAuthContext()
      if (auth.user) {
        await logAuditEvent({
          userId: auth.user.id,
          action: 'account_deletion_failed',
          resource: 'user',
          resourceId: auth.user.id,
          ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown',
          timestamp: new Date(),
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    } catch (auditError) {
      console.error('Failed to log audit event:', auditError)
    }

    return NextResponse.json(
      { error: 'Failed to delete account' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
