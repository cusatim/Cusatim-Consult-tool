import { 
  fieldExtensionsEstimator, 
  getComplexity, 
  simpleEstimator,
  ComplexityEstimatorArgs
} from 'graphql-query-complexity'
import { GraphQLError } from 'graphql'
import { separateOperations } from 'graphql'
import depthLimit from 'graphql-depth-limit'

// Configuration for query complexity
const COMPLEXITY_CONFIG = {
  // Maximum allowed query complexity
  maximumComplexity: process.env.NODE_ENV === 'production' ? 1000 : 2000,
  
  // Complexity estimator settings
  estimators: {
    scalar: 1,
    object: 2,
    list: 10,
    introspection: 1000, // High cost for introspection in production
    connection: 5
  },
  
  // Custom field complexities
  fieldComplexities: {
    // Make expensive operations have higher complexity
    'Query.documents': { complexity: 10 },
    'Query.searchDocuments': { complexity: 20 },
    'Document.versions': { complexity: 15 },
    'Document.collaborations': { complexity: 5 },
    'Organization.documents': { complexity: 15 },
    'Organization.members': { complexity: 10 },
    'User.ownedDocuments': { complexity: 10 },
    'User.collaborations': { complexity: 8 }
  }
}

// Query complexity analysis plugin
export const queryComplexityPlugin = {
  requestDidStart() {
    return {
      didResolveOperation({ request, document, schema }) {
        // Calculate query complexity
        const complexity = getComplexity({
          schema,
          query: document,
          estimators: [
            // Field extensions estimator (reads from schema extensions)
            fieldExtensionsEstimator(),
            // Simple estimator with custom scoring
            simpleEstimator({
              scalarCost: COMPLEXITY_CONFIG.estimators.scalar,
              objectCost: COMPLEXITY_CONFIG.estimators.object,
              listFactor: COMPLEXITY_CONFIG.estimators.list,
              introspectionCost: COMPLEXITY_CONFIG.estimators.introspection,
              defaultComplexity: 1
            }),
            // Custom field complexity estimator
            customComplexityEstimator
          ],
          variables: request.variables || {}
        })
        
        // Log complexity for monitoring
        console.log(`GraphQL Query Complexity: ${complexity}`, {
          operationName: request.operationName,
          variables: request.variables,
          timestamp: new Date().toISOString()
        })
        
        // Reject queries that exceed maximum complexity
        if (complexity > COMPLEXITY_CONFIG.maximumComplexity) {
          throw new GraphQLError(
            `Query complexity ${complexity} exceeds maximum allowed complexity ${COMPLEXITY_CONFIG.maximumComplexity}`,
            {
              extensions: {
                code: 'QUERY_COMPLEXITY_TOO_HIGH',
                complexity,
                maximumComplexity: COMPLEXITY_CONFIG.maximumComplexity
              }
            }
          )
        }
      }
    }
  }
}

// Custom complexity estimator for specific field types
function customComplexityEstimator({ 
  type, 
  field, 
  args, 
  childComplexity 
}: ComplexityEstimatorArgs): number | void {
  
  const fieldName = `${type.name}.${field.name}`
  
  // Check for custom field complexities
  if (COMPLEXITY_CONFIG.fieldComplexities[fieldName]) {
    const config = COMPLEXITY_CONFIG.fieldComplexities[fieldName]
    return config.complexity + childComplexity
  }
  
  // Higher cost for list fields with pagination
  if (field.type.toString().includes('[') && args.limit) {
    const limit = args.limit || 20
    return Math.min(limit * childComplexity, 100) // Cap at 100 even for large limits
  }
  
  // Higher cost for search operations
  if (field.name.includes('search') || field.name.includes('filter')) {
    return 5 + childComplexity
  }
  
  // Default complexity calculation
  return undefined
}

// Query depth limiting
const DEPTH_CONFIG = {
  maxDepth: process.env.NODE_ENV === 'production' ? 10 : 15
}

export const queryDepthLimitRule = depthLimit(DEPTH_CONFIG.maxDepth)

// Timeout protection for long-running queries
export const queryTimeoutPlugin = {
  requestDidStart() {
    return {
      willSendResponse(requestContext) {
        // Add query execution time to response headers
        const executionTime = Date.now() - (requestContext.request.http?.startTime || Date.now())
        
        if (requestContext.response.http) {
          requestContext.response.http.headers.set('x-query-execution-time', `${executionTime}ms`)
        }
        
        // Log slow queries for monitoring
        if (executionTime > 5000) { // 5 seconds
          console.warn('Slow GraphQL Query Detected', {
            operationName: requestContext.request.operationName,
            executionTime: `${executionTime}ms`,
            variables: requestContext.request.variables,
            query: requestContext.request.query
          })
        }
      }
    }
  }
}

// Rate limiting per query type
const QUERY_RATE_LIMITS = {
  'searchDocuments': { window: 60000, max: 30 }, // 30 searches per minute
  'createDocument': { window: 60000, max: 10 },  // 10 creates per minute
  'updateDocument': { window: 60000, max: 50 },  // 50 updates per minute
  'deleteDocument': { window: 60000, max: 5 },   // 5 deletes per minute
}

// In-memory store for rate limiting (should use Redis in production)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

export const queryRateLimitPlugin = {
  requestDidStart() {
    return {
      didResolveOperation({ request, contextValue }) {
        const operationName = request.operationName
        if (!operationName || !contextValue.user) return
        
        const rateLimitConfig = QUERY_RATE_LIMITS[operationName]
        if (!rateLimitConfig) return
        
        const key = `${contextValue.user.id}:${operationName}`
        const now = Date.now()
        
        let record = rateLimitStore.get(key)
        
        // Reset if window has expired
        if (!record || now > record.resetTime) {
          record = { count: 0, resetTime: now + rateLimitConfig.window }
          rateLimitStore.set(key, record)
        }
        
        record.count += 1
        
        if (record.count > rateLimitConfig.max) {
          const resetIn = Math.ceil((record.resetTime - now) / 1000)
          throw new GraphQLError(
            `Rate limit exceeded for operation ${operationName}. Try again in ${resetIn} seconds.`,
            {
              extensions: {
                code: 'RATE_LIMITED',
                operationName,
                resetIn
              }
            }
          )
        }
      }
    }
  }
}

// Query allowlist for production (only allow pre-approved queries)
const PRODUCTION_ALLOWLIST = [
  // Common queries that should be allowed in production
  'GetDocuments',
  'GetDocument',
  'CreateDocument',
  'UpdateDocument',
  'GetUser',
  'GetOrganizations',
  'SearchDocuments'
]

export const queryAllowlistPlugin = {
  requestDidStart() {
    return {
      didResolveOperation({ request }) {
        if (process.env.NODE_ENV === 'production' && request.operationName) {
          if (!PRODUCTION_ALLOWLIST.includes(request.operationName)) {
            throw new GraphQLError(
              `Operation ${request.operationName} is not allowed`,
              {
                extensions: {
                  code: 'OPERATION_NOT_ALLOWED',
                  operationName: request.operationName
                }
              }
            )
          }
        }
      }
    }
  }
}

// Combine all security plugins
export const securityPlugins = [
  queryComplexityPlugin,
  queryTimeoutPlugin,
  queryRateLimitPlugin,
  ...(process.env.NODE_ENV === 'production' ? [queryAllowlistPlugin] : [])
]

// Security validation rules
export const securityValidationRules = [
  queryDepthLimitRule
]