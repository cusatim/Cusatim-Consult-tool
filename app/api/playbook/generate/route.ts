// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { generateAIPlaybook } from '@/features/playbook-creation/services/ai-playbook-generator'
import type { Answer } from '@/features/playbook-creation/types'

/**
 * POST /api/playbook/generate
 * Server-side AI playbook generation endpoint
 */
export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await req.json()
    const { answers, userProfile } = body

    if (!answers) {
      return NextResponse.json(
        { error: 'Answers are required' },
        { status: 400 }
      )
    }

    console.log('🚀 Server-side AI playbook generation started')
    console.log('📋 Answers received:', Object.keys(answers).length)
    console.log('👤 User profile provided:', !!userProfile)

    // Generate playbook using server-side AI service
    const playbook = await generateAIPlaybook(
      answers,
      { userProfile: userProfile || undefined }
    )

    console.log('✅ AI playbook generated successfully:', playbook.title)

    return NextResponse.json({
      success: true,
      playbook
    })

  } catch (error) {
    console.error('❌ Server-side AI generation failed:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'AI generation failed'
    }, { status: 500 })
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
