// Import polyfills first to fix 'self is not defined' error
import '@/lib/polyfills.js'
import { NextRequest, NextResponse } from 'next/server'
import { getAuthContext, logAuditEvent } from '@/lib/auth'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { randomUUID } from 'crypto'
import { z } from 'zod'
import { FileValidation } from '@/lib/validation'

// Configure S3 client for Cloudflare R2
const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
  },
})

const MAX_FILE_SIZE = 2 * 1024 * 1024 // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

// Enhanced file validation schema for profile images
const ProfileImageValidation = FileValidation.upload.extend({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  size: z.number().int().min(1).max(MAX_FILE_SIZE)
})

export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const auth = await getAuthContext()
    if (!auth.isAuthenticated || !auth.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const formData = await req.formData()
    const file = formData.get('image') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No image file provided' },
        { status: 400 }
      )
    }

    // Validate file using Zod schema
    try {
      ProfileImageValidation.parse({
        filename: file.name,
        contentType: file.type,
        size: file.size
      })
    } catch (validationError) {
      // Log validation failure
      await logAuditEvent({
        userId: auth.user.id,
        action: 'PROFILE_IMAGE_UPLOAD_VALIDATION_FAILED',
        resource: 'user',
        resourceId: auth.user.id,
        timestamp: new Date(),
        success: false,
        error: validationError instanceof Error ? validationError.message : 'File validation failed'
      })

      return NextResponse.json(
        { error: validationError instanceof Error ? validationError.message : 'Invalid file' },
        { status: 400 }
      )
    }

    // Generate unique filename
    const fileExtension = file.name.split('.').pop()
    const fileName = `profile-images/${auth.user.id}/${randomUUID()}.${fileExtension}`

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload to R2
    const uploadParams = {
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
      CacheControl: 'public, max-age=31536000', // 1 year
    }

    await s3Client.send(new PutObjectCommand(uploadParams))

    // Generate public URL
    const imageUrl = `https://${process.env.CLOUDFLARE_R2_PUBLIC_DOMAIN}/${fileName}`

    return NextResponse.json({
      success: true,
      imageUrl,
      message: 'Image uploaded successfully'
    })

  } catch (error) {
    console.error('Profile image upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    )
  }
}

// Force dynamic rendering to prevent static analysis issues during build
export const dynamic = 'force-dynamic'
