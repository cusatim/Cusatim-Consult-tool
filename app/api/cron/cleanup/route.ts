/**
 * Vercel Cron Job for automated file cleanup
 * Configure in Vercel dashboard or vercel.json
 */

import { NextRequest, NextResponse } from 'next/server'
import { CleanupService } from '../../../../lib/cleanup-service'

export async function GET(request: NextRequest) {
  // Verify cron job authorization (Vercel provides this header)
  const authHeader = request.headers.get('authorization')
  
  if (process.env.NODE_ENV === 'production' && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('🗑️  Starting scheduled cleanup job...')
    
    const result = await CleanupService.processPendingCleanups()
    
    console.log(`✅ Cleanup completed: ${result.processed} files cleaned, ${result.errors} errors`)
    
    return NextResponse.json({
      success: true,
      processed: result.processed,
      errors: result.errors,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('❌ Cleanup job failed:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    }, { status: 500 })
  }
}

// Prevent caching
export const dynamic = 'force-dynamic'