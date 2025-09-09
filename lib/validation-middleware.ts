import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { sanitizeInput } from './validation'

/**
 * Validation middleware for API routes
 * Validates request body, query params, and headers against Zod schemas
 */
export interface ValidationOptions {
  body?: z.ZodSchema<any>
  query?: z.ZodSchema<any>
  params?: z.ZodSchema<any>
  headers?: z.ZodSchema<any>
}

export interface ValidatedRequest {
  body?: any
  query?: any
  params?: any
  headers?: any
  raw: NextRequest
}

export function createValidationMiddleware(options: ValidationOptions) {
  return async (request: NextRequest): Promise<{ 
    success: true, 
    data: ValidatedRequest 
  } | { 
    success: false, 
    error: NextResponse 
  }> => {
    try {
      const result: ValidatedRequest = { raw: request }

      // Validate request body
      if (options.body) {
        const contentType = request.headers.get('content-type')
        let bodyData: any

        if (contentType?.includes('application/json')) {
          try {
            bodyData = await request.json()
          } catch (error) {
            return {
              success: false,
              error: NextResponse.json(
                { error: 'Invalid JSON in request body' },
                { status: 400 }
              )
            }
          }
        } else if (contentType?.includes('multipart/form-data')) {
          const formData = await request.formData()
          bodyData = Object.fromEntries(formData.entries())
        } else if (contentType?.includes('application/x-www-form-urlencoded')) {
          const formData = await request.formData()
          bodyData = Object.fromEntries(formData.entries())
        } else if (options.body) {
          return {
            success: false,
            error: NextResponse.json(
              { error: 'Content-Type must be application/json, multipart/form-data, or application/x-www-form-urlencoded' },
              { status: 400 }
            )
          }
        }

        if (bodyData !== undefined) {
          result.body = sanitizeInput(options.body, bodyData)
        }
      }

      // Validate query parameters
      if (options.query) {
        const url = new URL(request.url)
        const queryParams = Object.fromEntries(url.searchParams.entries())
        result.query = sanitizeInput(options.query, queryParams)
      }

      // Validate URL parameters (for dynamic routes)
      if (options.params) {
        // Extract params from URL - this would need to be passed in from the route handler
        // For now, we'll skip this as it requires route-specific logic
        result.params = {}
      }

      // Validate headers
      if (options.headers) {
        const headers = Object.fromEntries(request.headers.entries())
        result.headers = sanitizeInput(options.headers, headers)
      }

      return { success: true, data: result }

    } catch (error) {
      console.error('Validation middleware error:', error)
      
      let errorMessage = 'Validation failed'
      if (error instanceof Error) {
        errorMessage = error.message
      }

      return {
        success: false,
        error: NextResponse.json(
          { error: errorMessage },
          { status: 400 }
        )
      }
    }
  }
}

/**
 * Higher-order function to wrap API route handlers with validation
 */
export function withValidation<T = any>(
  options: ValidationOptions,
  handler: (req: ValidatedRequest, context?: any) => Promise<NextResponse> | NextResponse
) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const middleware = createValidationMiddleware(options)
    const validation = await middleware(request)

    if (!validation.success) {
      return validation.error
    }

    try {
      return await handler(validation.data, context)
    } catch (error) {
      console.error('API route handler error:', error)
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  }
}

/**
 * Utility to extract route parameters from Next.js context
 */
export function extractRouteParams(context: any): Record<string, string> {
  return context?.params || {}
}

/**
 * Common validation schemas for API routes
 */
export const CommonValidation = {
  idParam: z.object({
    id: z.string().uuid('Invalid ID format')
  }),
  
  paginationQuery: z.object({
    limit: z.string().transform(Number).pipe(z.number().int().min(1).max(100)).default('20'),
    offset: z.string().transform(Number).pipe(z.number().int().min(0)).default('0')
  }),
  
  searchQuery: z.object({
    query: z.string().max(200).optional(),
    sortBy: z.enum(['createdAt', 'updatedAt', 'title']).default('updatedAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc')
  }),

  authHeaders: z.object({
    authorization: z.string().startsWith('Bearer ').optional()
  })
}