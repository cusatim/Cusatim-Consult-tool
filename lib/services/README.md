# Services Layer

## Overview
Core business logic and external API integrations. This directory contains service classes that handle data operations, third-party integrations, and business rule enforcement.

## Service Categories

### **Core Services**
- `auth.service.ts` - User authentication and session management
- `user.service.ts` - User profile operations and preferences
- `organization.service.ts` - Multi-tenant organization management

### **Document Services** 
- `document.service.ts` - Document CRUD operations and versioning
- `template.service.ts` - Template management and customization
- `export.service.ts` - Document export in multiple formats

### **AI Integration Services**
- `ai-orchestrator.service.ts` - Main AI workflow coordination
- `claude.service.ts` - Anthropic Claude API integration
- `question-routing.service.ts` - Intelligent question flow management

### **External Integrations**
- `email.service.ts` - Email notifications and marketing
- `storage.service.ts` - File upload and cloud storage
- `analytics.service.ts` - User behavior and performance tracking

## Service Pattern

### **Base Service Structure**
```typescript
export class EntityService {
  // CRUD Operations
  static async create(data: CreateEntityDto): Promise<Entity>
  static async findById(id: string): Promise<Entity | null>
  static async findMany(filter: FilterOptions): Promise<Entity[]>
  static async update(id: string, data: UpdateEntityDto): Promise<Entity>
  static async delete(id: string): Promise<void>
  
  // Business Logic
  static async customBusinessMethod(params: CustomParams): Promise<Result>
}
```

### **Error Handling Pattern**
```typescript
import { AppError, ErrorCode } from '@/lib/errors'

export class UserService {
  static async findById(id: string): Promise<User | null> {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
        include: { profile: true }
      })
      
      if (!user) {
        throw new AppError(
          ErrorCode.USER_NOT_FOUND,
          `User with ID ${id} not found`
        )
      }
      
      return user
    } catch (error) {
      if (error instanceof AppError) throw error
      throw new AppError(ErrorCode.DATABASE_ERROR, 'Failed to fetch user')
    }
  }
}
```

## Key Services Documentation

### **Auth Service (`auth.service.ts`)**
**Purpose**: Handle user authentication, session management, and security
**Key Methods**:
- `validateSession()` - Verify JWT tokens and session validity
- `createAuditLog()` - Log security events and user actions
- `enforceRateLimit()` - Prevent abuse and brute force attacks
- `refreshToken()` - Handle token refresh and rotation

**Usage Example**:
```typescript
import { AuthService } from '@/lib/services/auth.service'

// Validate user session
const session = await AuthService.validateSession(token)
if (!session) {
  throw new AppError(ErrorCode.UNAUTHORIZED, 'Invalid session')
}

// Log security event
await AuthService.createAuditLog({
  userId: session.user.id,
  action: 'LOGIN_SUCCESS',
  ipAddress: request.ip,
  userAgent: request.headers['user-agent']
})
```

### **AI Orchestrator (`ai-orchestrator.service.ts`)**
**Purpose**: Coordinate AI workflows and manage conversation context
**Key Methods**:
- `generateResponse()` - Generate AI responses with context
- `routeQuestion()` - Determine appropriate AI model/prompt
- `manageContext()` - Maintain conversation state and memory
- `optimizePrompts()` - A/B test and improve prompts

**Usage Example**:
```typescript
import { AIOrchestrator } from '@/lib/ai/services/ai-orchestrator.service'

// Generate contextual response
const response = await AIOrchestrator.generateResponse({
  userQuery: "How should I structure my team?",
  userProfile: user.profile,
  conversationHistory: session.messages,
  documentContext: currentPlaybook
})
```

### **Document Service (`document.service.ts`)**
**Purpose**: Manage document lifecycle, versioning, and collaboration
**Key Methods**:
- `createDocument()` - Create new documents with templates
- `updateContent()` - Handle content updates with conflict resolution
- `shareDocument()` - Manage sharing permissions and access control
- `exportDocument()` - Generate exports in multiple formats

**Usage Example**:
```typescript
import { DocumentService } from '@/lib/services/document.service'

// Create new playbook
const playbook = await DocumentService.createDocument({
  title: "Product Launch Strategy",
  type: "PLAYBOOK",
  templateId: "product-launch-template",
  userId: user.id,
  organizationId: user.organizationId
})
```

## Database Integration

### **Prisma Client Usage**
All services use a centralized Prisma client:
```typescript
import { prisma } from '@/lib/prisma'

export class ExampleService {
  static async findWithRelations(id: string) {
    return await prisma.entity.findUnique({
      where: { id },
      include: {
        relatedEntity: true,
        nestedRelation: {
          include: { deepRelation: true }
        }
      }
    })
  }
}
```

### **Transaction Handling**
For operations requiring multiple database calls:
```typescript
export class UserService {
  static async createUserWithProfile(userData: CreateUserDto) {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: userData
      })
      
      const profile = await tx.userProfile.create({
        data: {
          userId: user.id,
          ...userData.profile
        }
      })
      
      return { user, profile }
    })
  }
}
```

## Caching Strategy

### **Service-Level Caching**
```typescript
import { cache } from '@/lib/cache'

export class TemplateService {
  static async getPopularTemplates() {
    const cacheKey = 'templates:popular'
    
    // Check cache first
    const cached = await cache.get(cacheKey)
    if (cached) return cached
    
    // Fetch from database
    const templates = await prisma.template.findMany({
      where: { featured: true },
      orderBy: { usageCount: 'desc' },
      take: 10
    })
    
    // Cache for 1 hour
    await cache.set(cacheKey, templates, 3600)
    
    return templates
  }
}
```

## Testing Services

### **Unit Testing Pattern**
```typescript
// __tests__/services/user.service.test.ts
import { UserService } from '@/lib/services/user.service'
import { prismaMock } from '@/lib/test-utils'

jest.mock('@/lib/prisma', () => ({
  prisma: prismaMock
}))

describe('UserService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })
  
  it('should create user with profile', async () => {
    const mockUser = { id: '1', email: 'test@example.com' }
    prismaMock.user.create.mockResolvedValue(mockUser)
    
    const result = await UserService.create({
      email: 'test@example.com',
      name: 'Test User'
    })
    
    expect(result).toEqual(mockUser)
    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'test@example.com'
      })
    })
  })
})
```

## Performance Considerations

### **Query Optimization**
- Use `select` to limit returned fields
- Leverage `include` vs separate queries
- Implement pagination for large datasets
- Use database indexes for common queries

### **Async/Await Best Practices**
- Always handle promises properly
- Use concurrent execution where possible
- Implement proper timeout handling
- Handle errors at service boundaries

### **Memory Management**
- Avoid holding large objects in memory
- Stream large data operations
- Clean up resources and connections
- Monitor service memory usage

## Adding New Services

### **Service Checklist**
1. **Create service class** with static methods
2. **Implement error handling** with AppError
3. **Add TypeScript interfaces** for all parameters
4. **Include JSDoc documentation** with examples
5. **Add unit tests** with mocked dependencies
6. **Update this README** with service documentation

### **Integration Points**
- **API Routes**: Services are called from `/app/api/*` endpoints
- **Components**: Never import services directly in components
- **Hooks**: Custom hooks can wrap service calls for React
- **Middleware**: Services can be used in Next.js middleware

## Security Guidelines

### **Data Sanitization**
```typescript
import { sanitize } from '@/lib/security'

export class ContentService {
  static async createContent(data: ContentDto) {
    const sanitized = sanitize(data.content)
    return await prisma.content.create({
      data: { ...data, content: sanitized }
    })
  }
}
```

### **Authorization Checks**
```typescript
export class DocumentService {
  static async updateDocument(id: string, userId: string, data: UpdateDto) {
    // Verify ownership/permissions first
    const document = await this.findById(id)
    if (document.userId !== userId) {
      throw new AppError(ErrorCode.FORBIDDEN, 'Access denied')
    }
    
    return await prisma.document.update({
      where: { id },
      data
    })
  }
}
```

## Monitoring & Observability

### **Service Metrics**
- Track service call duration and success rates
- Monitor database query performance
- Log service errors with context
- Measure external API integration health

### **Logging Pattern**
```typescript
import { logger } from '@/lib/logger'

export class PaymentService {
  static async processPayment(paymentData: PaymentDto) {
    logger.info('Processing payment', { 
      userId: paymentData.userId,
      amount: paymentData.amount 
    })
    
    try {
      const result = await externalPaymentAPI.charge(paymentData)
      logger.info('Payment successful', { transactionId: result.id })
      return result
    } catch (error) {
      logger.error('Payment failed', { 
        error: error.message,
        paymentData: { ...paymentData, cardNumber: '[REDACTED]' }
      })
      throw error
    }
  }
}
```