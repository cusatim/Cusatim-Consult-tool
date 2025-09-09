import { z } from 'zod'
import DOMPurify from 'isomorphic-dompurify'

// Base validation schemas
export const BaseSchemas = {
  id: z.string().uuid('Invalid ID format'),
  email: z.string().email('Invalid email format'),
  name: z.string().min(1, 'Name required').max(100, 'Name too long'),
  title: z.string().min(1, 'Title required').max(500, 'Title too long'),
  description: z.string().max(2000, 'Description too long').optional(),
  content: z.any().transform((val) => {
    // Sanitize any HTML content
    if (typeof val === 'string') {
      return DOMPurify.sanitize(val)
    }
    return val
  }),
  url: z.string().url('Invalid URL format').optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Invalid slug format').min(1).max(100).optional(),
  tags: z.array(z.string().max(50)).max(10).optional().default([])
}

// Document validation schemas
export const DocumentValidation = {
  create: z.object({
    title: BaseSchemas.title,
    type: z.enum(['PLAYBOOK', 'WORKSTREAM', 'POLICY', 'STRATEGY']),
    content: BaseSchemas.content.optional(),
    organizationId: BaseSchemas.id.optional(),
    tags: BaseSchemas.tags
  }),
  
  update: z.object({
    id: BaseSchemas.id,
    title: BaseSchemas.title.optional(),
    content: BaseSchemas.content.optional(),
    status: z.enum(['DRAFT', 'REVIEW', 'ACTIVE', 'UPDATING', 'ARCHIVED']).optional(),
    tags: BaseSchemas.tags,
    progress: z.number().min(0).max(100).optional()
  }),
  
  delete: z.object({
    id: BaseSchemas.id
  }),
  
  share: z.object({
    documentId: BaseSchemas.id,
    userId: BaseSchemas.id,
    permission: z.enum(['VIEWER', 'COMMENTER', 'EDITOR', 'OWNER'])
  }),
  
  export: z.object({
    id: BaseSchemas.id,
    format: z.enum(['PDF', 'MARKDOWN', 'JSON']),
    options: z.object({
      includeMetadata: z.boolean().default(true),
      includeComments: z.boolean().default(false),
      includeVersionHistory: z.boolean().default(false)
    }).optional().default({})
  })
}

// User validation schemas
export const UserValidation = {
  register: z.object({
    name: BaseSchemas.name,
    email: BaseSchemas.email,
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
        'Password must contain uppercase, lowercase, number, and special character')
  }),
  
  update: z.object({
    id: BaseSchemas.id,
    name: BaseSchemas.name.optional(),
    email: BaseSchemas.email.optional(),
    image: BaseSchemas.url
  }),
  
  changePassword: z.object({
    currentPassword: z.string().min(1, 'Current password required'),
    newPassword: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
        'Password must contain uppercase, lowercase, number, and special character')
  }),
  
  resetPassword: z.object({
    email: BaseSchemas.email
  })
}

// Organization validation schemas
export const OrganizationValidation = {
  create: z.object({
    name: z.string().min(1, 'Organization name required').max(100, 'Name too long'),
    description: BaseSchemas.description
  }),
  
  update: z.object({
    id: BaseSchemas.id,
    name: z.string().min(1, 'Organization name required').max(100, 'Name too long').optional(),
    description: BaseSchemas.description
  }),
  
  addMember: z.object({
    organizationId: BaseSchemas.id,
    email: BaseSchemas.email,
    role: z.enum(['MEMBER', 'ADMIN', 'OWNER']).default('MEMBER')
  }),
  
  updateMemberRole: z.object({
    organizationId: BaseSchemas.id,
    userId: BaseSchemas.id,
    role: z.enum(['MEMBER', 'ADMIN', 'OWNER'])
  }),
  
  removeMember: z.object({
    organizationId: BaseSchemas.id,
    userId: BaseSchemas.id
  })
}

// Workstream validation schemas
export const WorkstreamValidation = {
  create: z.object({
    title: BaseSchemas.title,
    description: BaseSchemas.description,
    steps: z.array(z.object({
      title: z.string().min(1, 'Step title required').max(200),
      description: z.string().max(1000).optional(),
      order: z.number().int().min(0),
      completed: z.boolean().default(false),
      dueDate: z.string().datetime().optional()
    })).default([]),
    organizationId: BaseSchemas.id.optional(),
    tags: BaseSchemas.tags
  }),
  
  update: z.object({
    id: BaseSchemas.id,
    title: BaseSchemas.title.optional(),
    description: BaseSchemas.description,
    status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'ON_HOLD']).optional(),
    steps: z.array(z.object({
      id: BaseSchemas.id.optional(),
      title: z.string().min(1, 'Step title required').max(200),
      description: z.string().max(1000).optional(),
      order: z.number().int().min(0),
      completed: z.boolean().default(false),
      dueDate: z.string().datetime().optional()
    })).optional(),
    tags: BaseSchemas.tags,
    progress: z.number().min(0).max(100).optional()
  }),
  
  updateStep: z.object({
    workstreamId: BaseSchemas.id,
    stepId: BaseSchemas.id,
    completed: z.boolean().optional(),
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(1000).optional()
  })
}

// Comment validation schemas
export const CommentValidation = {
  create: z.object({
    documentId: BaseSchemas.id,
    content: z.string().min(1, 'Comment content required').max(2000, 'Comment too long'),
    parentId: BaseSchemas.id.optional() // For nested comments
  }),
  
  update: z.object({
    id: BaseSchemas.id,
    content: z.string().min(1, 'Comment content required').max(2000, 'Comment too long')
  }),
  
  delete: z.object({
    id: BaseSchemas.id
  })
}

// Search and filtering validation
export const SearchValidation = {
  documents: z.object({
    query: z.string().max(200).optional(),
    type: z.enum(['PLAYBOOK', 'WORKSTREAM', 'POLICY', 'STRATEGY']).optional(),
    status: z.enum(['DRAFT', 'REVIEW', 'ACTIVE', 'UPDATING', 'ARCHIVED']).optional(),
    organizationId: BaseSchemas.id.optional(),
    tags: z.array(z.string()).optional(),
    limit: z.number().int().min(1).max(100).default(20),
    offset: z.number().int().min(0).default(0),
    sortBy: z.enum(['createdAt', 'updatedAt', 'title', 'progress']).default('updatedAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc')
  }),
  
  users: z.object({
    query: z.string().max(200).optional(),
    organizationId: BaseSchemas.id.optional(),
    role: z.enum(['MEMBER', 'ADMIN', 'OWNER']).optional(),
    limit: z.number().int().min(1).max(100).default(20),
    offset: z.number().int().min(0).default(0)
  })
}

// File upload validation
export const FileValidation = {
  upload: z.object({
    filename: z.string().min(1, 'Filename required').max(255),
    contentType: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9!#$&\-\^_]*\/[a-zA-Z0-9][a-zA-Z0-9!#$&\-\^_.]*$/, 'Invalid content type'),
    size: z.number().int().min(1).max(50 * 1024 * 1024), // 50MB max
    documentId: BaseSchemas.id.optional()
  })
}

// Pagination validation
export const PaginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0)
})

// Generic validation function
export function sanitizeInput<T>(schema: z.ZodSchema<T>, data: unknown): T {
  try {
    return schema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      const message = error.errors.map(err => `${err.path.join('.')}: ${err.message}`).join(', ')
      throw new Error(`Validation failed: ${message}`)
    }
    throw error
  }
}

// Sanitize HTML content
export function sanitizeHtml(content: string): string {
  return DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['b', 'i', 'u', 'strong', 'em', 'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre'],
    ALLOWED_ATTR: ['href', 'title', 'class'],
    FORBID_SCRIPT: true,
    FORBID_TAGS: ['script', 'object', 'embed', 'iframe', 'form', 'input', 'select', 'textarea', 'button']
  })
}

// Email validation helper
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// Password strength validation helper
export function validatePasswordStrength(password: string): {
  isValid: boolean
  score: number
  feedback: string[]
} {
  const feedback: string[] = []
  let score = 0
  
  if (password.length >= 8) score += 1
  else feedback.push('Password should be at least 8 characters long')
  
  if (/[a-z]/.test(password)) score += 1
  else feedback.push('Password should contain lowercase letters')
  
  if (/[A-Z]/.test(password)) score += 1
  else feedback.push('Password should contain uppercase letters')
  
  if (/\d/.test(password)) score += 1
  else feedback.push('Password should contain numbers')
  
  if (/[@$!%*?&]/.test(password)) score += 1
  else feedback.push('Password should contain special characters')
  
  return {
    isValid: score >= 4,
    score,
    feedback
  }
}

// Export all validation schemas as a single object for easy import
export const ValidationSchemas = {
  Document: DocumentValidation,
  User: UserValidation,
  Organization: OrganizationValidation,
  Workstream: WorkstreamValidation,
  Comment: CommentValidation,
  Search: SearchValidation,
  File: FileValidation,
  Base: BaseSchemas,
  Pagination: PaginationSchema
}