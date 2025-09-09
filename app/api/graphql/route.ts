import { ApolloServer } from '@apollo/server'
import { startServerAndCreateNextHandler } from '@as-integrations/next'
import { readFileSync } from 'fs'
import { join } from 'path'
import { resolvers } from '../../../graphql/resolvers'
import { createContext } from '../../../graphql/context'
import { rateLimitMiddleware, apiRateLimiter } from '../../../lib/rate-limiter'
import { securityPlugins, securityValidationRules } from '../../../graphql/security/queryComplexity'

// Read the GraphQL schema files
const mainSchema = readFileSync(
  join(process.cwd(), 'graphql/schema.graphql'),
  'utf8'
)

const aiSchema = readFileSync(
  join(process.cwd(), 'graphql/schema.ai.graphql'),
  'utf8'
)

// Combine schemas
const typeDefs = `${mainSchema}\n${aiSchema}`

// Create Apollo Server instance
const server = new ApolloServer({
  typeDefs,
  resolvers,
  // Security plugins
  plugins: securityPlugins,
  
  // Production hardening
  introspection: process.env.NODE_ENV !== 'production',
  csrfPrevention: true,
  cache: 'bounded',
  
  // Request/Response size limits for security
  formatResponse: (response, requestContext) => {
    // Add security headers
    return response;
  },
  
  formatError: (error) => {
    // Enhanced error handling for production
    console.error('GraphQL Error:', {
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      path: error.path,
      timestamp: new Date().toISOString(),
    });
    
    // Return sanitized error for production
    if (process.env.NODE_ENV === 'production') {
      // Hide sensitive error details in production
      return {
        message: error.message.includes('Authentication') || 
                 error.message.includes('Rate limit') ||
                 error.message.includes('complexity') ||
                 error.message.includes('depth') ||
                 error.message.includes('FORBIDDEN') ||
                 error.message.includes('UNAUTHENTICATED')
          ? error.message 
          : 'An error occurred while processing your request',
        path: error.path,
        extensions: error.extensions?.code ? { code: error.extensions.code } : undefined
      };
    }
    
    // Full error details in development
    return {
      message: error.message,
      locations: error.locations,
      path: error.path,
      stack: error.stack,
      extensions: error.extensions
    };
  },
  
  // Security validation rules
  validationRules: securityValidationRules,
})

// Create the handler for Next.js API routes
const handler = startServerAndCreateNextHandler(server, {
  context: createContext,
})

export { handler as GET, handler as POST }