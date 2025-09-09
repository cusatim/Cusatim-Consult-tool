import { NextResponse } from 'next/server'
import { claudeService } from '@/lib/ai/services/claude.service'

/**
 * Test endpoint to validate Claude API connection
 * GET /api/test/claude
 */
export async function GET() {
  try {
    console.log('🔍 Testing Claude API connection...')
    console.log('🔑 ANTHROPIC_API_KEY configured:', !!process.env.ANTHROPIC_API_KEY)
    console.log('🔑 API Key length:', process.env.ANTHROPIC_API_KEY?.length || 0)
    
    // Test with a simple message
    const testMessage = [{ 
      role: 'user' as const, 
      content: 'Respond with exactly: "Claude API connection successful"' 
    }]
    
    const response = await claudeService.sendMessage(testMessage)
    
    console.log('✅ Claude API test successful')
    console.log('📝 Response:', response.content?.slice(0, 100))
    
    return NextResponse.json({
      success: true,
      message: 'Claude API connection working',
      response: response.content,
      apiKeyConfigured: !!process.env.ANTHROPIC_API_KEY,
      apiKeyLength: process.env.ANTHROPIC_API_KEY?.length || 0
    })
    
  } catch (error) {
    console.error('❌ Claude API test failed:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      apiKeyConfigured: !!process.env.ANTHROPIC_API_KEY,
      apiKeyLength: process.env.ANTHROPIC_API_KEY?.length || 0
    }, { status: 500 })
  }
}