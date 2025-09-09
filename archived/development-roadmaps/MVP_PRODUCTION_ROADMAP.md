# 🗺️ MVP Production Roadmap
**Transform localStorage MVP → Production-Ready Platform**

---

## 📋 **Executive Summary**

### **Cost-Effective Stack Overview**
| Service | Tier | Monthly Cost | Key Limits |
|---------|------|--------------|------------|
| **Vercel** | Hobby (Free) | $0 | 60 compute hours, unlimited projects |
| **Neon PostgreSQL** | Free | $0 | 0.5 GB storage, 50 compute hours |
| **Cloudflare R2** | Free | $0 | 10 GB storage, 1M Class A ops, 10M Class B ops |
| **Cloudflare CDN** | Free | $0 | Unlimited bandwidth, basic DDoS protection |
| **Total Cost** | | **$0/month** | Perfect for MVP validation |

### **Architecture Migration**
```
BEFORE: Next.js + localStorage + Mock Data
AFTER:  Next.js + GraphQL + Neon DB + Cloudflare R2 + NextAuth
```

---

## 🚀 **PHASE 1: Database Foundation & Migration**
**Duration:** Days 1-7 | **Focus:** Replace localStorage with PostgreSQL

### **Milestone 1.1: Database Schema & Prisma Setup**
**Timeline:** Days 1-2

#### **Deliverables:**
- [ ] Neon PostgreSQL database provisioned and configured
- [ ] Prisma schema designed with all core entities
- [ ] Database migrations created and tested
- [ ] Connection pooling configured for efficiency
- [ ] Development seed data populated

#### **Database Schema Design:**
```sql
-- Core Tables (optimized for 0.5GB limit)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  owner_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  type VARCHAR(50) NOT NULL, -- playbook, workstream, policy, strategy
  status VARCHAR(50) DEFAULT 'draft',
  content JSONB,
  owner_id UUID REFERENCES users(id),
  organization_id UUID REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP NULL
);

CREATE TABLE workstreams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'draft',
  steps JSONB DEFAULT '[]',
  owner_id UUID REFERENCES users(id),
  organization_id UUID REFERENCES organizations(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE collaborations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  document_id UUID REFERENCES documents(id),
  role VARCHAR(50) DEFAULT 'viewer', -- owner, editor, viewer
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_documents_owner ON documents(owner_id);
CREATE INDEX idx_documents_org ON documents(organization_id);
CREATE INDEX idx_documents_status ON documents(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_workstreams_owner ON workstreams(owner_id);
CREATE INDEX idx_collaborations_user ON collaborations(user_id);
CREATE INDEX idx_collaborations_doc ON collaborations(document_id);
```

#### **✅ Validation Checkpoint 1.1:**
```typescript
Acceptance Criteria:
- [ ] Database schema validates with `prisma db push`
- [ ] All existing localStorage data structures mapped to DB schema
- [ ] Connection pooling handles 10+ concurrent connections
- [ ] Seed data populates successfully (users, docs, workstreams)
- [ ] Query performance <50ms for basic SELECT operations
- [ ] Migration rollback tested and working
- [ ] Database usage <100MB (well under 0.5GB limit)
```

---

### **Milestone 1.2: API Layer Migration**
**Timeline:** Days 3-5

#### **Deliverables:**
- [ ] Replace `WorkstreamApi.ts` localStorage calls with Prisma queries
- [ ] Replace `DocumentApi.ts` localStorage calls with Prisma queries  
- [ ] Replace `PlaybookApi.ts` localStorage calls with Prisma queries
- [ ] Implement comprehensive data validation with Zod schemas
- [ ] Add error handling and logging middleware
- [ ] Create transaction handling for complex operations

#### **Migration Strategy:**
```typescript
// BEFORE: localStorage approach
static getDocuments(): Document[] {
  const stored = localStorage.getItem("documents")
  return stored ? JSON.parse(stored) : []
}

// AFTER: Prisma + validation
static async getDocuments(filter?: DocumentFilter): Promise<Document[]> {
  const validatedFilter = DocumentFilterSchema.parse(filter)
  
  return await prisma.document.findMany({
    where: {
      deletedAt: null,
      ...(validatedFilter.status && { status: validatedFilter.status }),
      ...(validatedFilter.type && { type: validatedFilter.type }),
    },
    include: {
      owner: true,
      collaborations: { include: { user: true } },
    },
    orderBy: { updatedAt: 'desc' }
  })
}
```

#### **✅ Validation Checkpoint 1.2:**
```typescript
Acceptance Criteria:
- [ ] All existing API methods work with Prisma (CRUD operations)
- [ ] Data validation prevents invalid inputs (Zod schemas)
- [ ] Error responses are user-friendly and secure
- [ ] No data loss during API method replacement
- [ ] API response times consistently <200ms
- [ ] Transaction rollbacks work properly for failed operations
- [ ] Relationships (owner, collaborators) load correctly
```

---

### **Milestone 1.3: Data Migration Strategy**
**Timeline:** Days 6-7

#### **Deliverables:**
- [ ] Migration scripts for existing localStorage data
- [ ] Backup and restore procedures documented
- [ ] Data integrity verification scripts
- [ ] Rollback mechanism tested and documented
- [ ] User session preservation during migration

#### **Migration Scripts:**
```typescript
// Migration utility functions
export const migrateLocalStorageData = async () => {
  // 1. Extract localStorage data
  const documents = getStoredDocuments()
  const workstreams = getStoredWorkstreams()
  const playbooks = getStoredPlaybooks()
  
  // 2. Transform and validate data
  const validatedDocs = documents.map(doc => DocumentSchema.parse(doc))
  
  // 3. Batch insert to database
  await prisma.$transaction([
    prisma.document.createMany({ data: validatedDocs }),
    prisma.workstream.createMany({ data: validatedWorkstreams }),
    // ... other entities
  ])
  
  // 4. Verify data integrity
  const verification = await verifyDataIntegrity()
  if (!verification.success) {
    throw new Error('Data migration failed verification')
  }
}
```

#### **✅ Validation Checkpoint 1.3:**
```typescript
Acceptance Criteria:
- [ ] All localStorage data successfully migrated to database
- [ ] Data integrity checks pass (document counts, relationships)
- [ ] User sessions remain active during migration process
- [ ] Zero data corruption or loss detected
- [ ] Rollback tested and completes within 5 minutes
- [ ] Migration process is repeatable and idempotent
- [ ] All foreign key relationships are correctly established
```

---

## 🔧 **PHASE 2: GraphQL API Development**
**Duration:** Days 8-14 | **Focus:** Modern API with type safety

### **Milestone 2.1: GraphQL Schema Design**
**Timeline:** Days 8-9

#### **Deliverables:**
- [ ] Complete GraphQL schema definition (`schema.graphql`)
- [ ] Type definitions for all entities and relationships
- [ ] Query/Mutation/Subscription operations defined
- [ ] Input validation types and custom scalars
- [ ] Comprehensive schema documentation

#### **GraphQL Schema:**
```graphql
# User Management
type User {
  id: ID!
  email: String!
  name: String
  organizations: [Organization!]!
  documents: [Document!]!
  createdAt: DateTime!
  updatedAt: DateTime!
}

# Organization/Workspace
type Organization {
  id: ID!
  name: String!
  owner: User!
  members: [User!]!
  documents: [Document!]!
  createdAt: DateTime!
}

# Core Document Entity
type Document {
  id: ID!
  title: String!
  type: DocumentType!
  status: DocumentStatus!
  content: JSON
  progress: Int!
  owner: User!
  collaborators: [User!]!
  organization: Organization!
  versions: [DocumentVersion!]!
  tags: [String!]!
  createdAt: DateTime!
  updatedAt: DateTime!
}

enum DocumentType {
  PLAYBOOK
  WORKSTREAM
  POLICY
  STRATEGY
}

enum DocumentStatus {
  DRAFT
  REVIEW
  ACTIVE
  UPDATING
  ARCHIVED
}

# Workstream Management
type Workstream {
  id: ID!
  title: String!
  description: String
  status: WorkstreamStatus!
  steps: [WorkstreamStep!]!
  owner: User!
  collaborators: [User!]!
  progress: Int!
  tags: [String!]!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type WorkstreamStep {
  id: ID!
  title: String!
  description: String
  status: StepStatus!
  assignee: User
  dueDate: DateTime
  dependencies: [String!]!
  resources: [String!]!
}

# Mutations
type Mutation {
  # Document Operations
  createDocument(input: CreateDocumentInput!): Document!
  updateDocument(id: ID!, input: UpdateDocumentInput!): Document!
  deleteDocument(id: ID!): Boolean!
  duplicateDocument(id: ID!): Document!
  
  # Workstream Operations
  createWorkstream(input: CreateWorkstreamInput!): Workstream!
  updateWorkstream(id: ID!, input: UpdateWorkstreamInput!): Workstream!
  deleteWorkstream(id: ID!): Boolean!
  
  # Collaboration
  addCollaborator(documentId: ID!, userId: ID!, role: CollaborationRole!): Boolean!
  removeCollaborator(documentId: ID!, userId: ID!): Boolean!
  
  # File Operations
  generateUploadUrl(filename: String!, contentType: String!): UploadUrlResponse!
}

# Queries
type Query {
  # User Queries
  me: User
  user(id: ID!): User
  
  # Document Queries
  documents(filter: DocumentFilter): [Document!]!
  document(id: ID!): Document
  
  # Workstream Queries
  workstreams(filter: WorkstreamFilter): [Workstream!]!
  workstream(id: ID!): Workstream
  
  # Search
  searchContent(query: String!, types: [DocumentType!]): [SearchResult!]!
}

# Subscriptions for real-time updates
type Subscription {
  documentUpdated(id: ID!): Document!
  collaborationAdded(documentId: ID!): Collaboration!
}

# Input Types
input CreateDocumentInput {
  title: String!
  type: DocumentType!
  content: JSON
  organizationId: ID!
  tags: [String!]
}

input UpdateDocumentInput {
  title: String
  content: JSON
  status: DocumentStatus
  tags: [String!]
}

input DocumentFilter {
  status: [DocumentStatus!]
  type: [DocumentType!]
  search: String
  tags: [String!]
  organizationId: ID
}

# Custom Scalars
scalar DateTime
scalar JSON

# File Upload Response
type UploadUrlResponse {
  uploadUrl: String!
  publicUrl: String!
  expiresAt: DateTime!
}
```

#### **✅ Validation Checkpoint 2.1:**
```typescript
Acceptance Criteria:
- [ ] Schema compiles without errors in GraphQL playground
- [ ] All current API operations have GraphQL equivalents
- [ ] Schema follows GraphQL best practices (naming, structure)
- [ ] Auto-completion works in GraphQL IDE
- [ ] Schema documentation is comprehensive and clear
- [ ] Input validation types prevent invalid operations
- [ ] Relationships are properly defined (User → Documents, etc.)
```

---

### **Milestone 2.2: Apollo Server Integration**
**Timeline:** Days 10-11

#### **Deliverables:**
- [ ] Apollo Server v4 configured with Next.js 14 App Router
- [ ] Resolvers implemented for all queries and mutations
- [ ] Authentication middleware integrated with NextAuth
- [ ] Error handling and structured logging
- [ ] Query complexity limiting and rate limiting
- [ ] GraphQL playground enabled for development

#### **Apollo Server Setup:**
```typescript
// app/api/graphql/route.ts
import { ApolloServer } from '@apollo/server'
import { startServerAndCreateNextHandler } from '@as-integrations/next'
import { NextRequest } from 'next/server'
import { typeDefs } from '@/graphql/schema'
import { resolvers } from '@/graphql/resolvers'
import { createContext } from '@/graphql/context'

const server = new ApolloServer({
  typeDefs,
  resolvers,
  plugins: [
    // Query complexity limiting
    {
      requestDidStart() {
        return {
          didResolveOperation({ request, document }) {
            const complexity = getComplexity({
              estimators: [
                fieldExtensionsEstimator(),
                simpleEstimator({ maximumComplexity: 1000 })
              ],
              maximumComplexity: 1000,
              variables: request.variables,
              document,
            })
            
            if (complexity > 1000) {
              throw new Error(`Query too complex: ${complexity}. Max allowed: 1000`)
            }
          }
        }
      }
    }
  ]
})

const handler = startServerAndCreateNextHandler<NextRequest>(server, {
  context: async (req) => createContext(req)
})

export { handler as GET, handler as POST }
```

#### **Context & Authentication:**
```typescript
// graphql/context.ts
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export interface Context {
  user?: {
    id: string
    email: string
    name?: string
  }
  prisma: typeof prisma
  req: NextRequest
}

export async function createContext(req: NextRequest): Promise<Context> {
  const session = await getServerSession(authOptions)
  
  return {
    user: session?.user ? {
      id: session.user.id,
      email: session.user.email!,
      name: session.user.name || undefined
    } : undefined,
    prisma,
    req
  }
}
```

#### **Sample Resolvers:**
```typescript
// graphql/resolvers/documentResolvers.ts
export const documentResolvers = {
  Query: {
    documents: async (parent, args, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const { filter } = args
      return await context.prisma.document.findMany({
        where: {
          deletedAt: null,
          OR: [
            { ownerId: context.user.id },
            {
              collaborations: {
                some: { userId: context.user.id }
              }
            }
          ],
          ...(filter?.status && { status: { in: filter.status } }),
          ...(filter?.type && { type: { in: filter.type } }),
          ...(filter?.search && {
            OR: [
              { title: { contains: filter.search, mode: 'insensitive' } },
              { content: { path: ['text'], string_contains: filter.search } }
            ]
          })
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } }
        },
        orderBy: { updatedAt: 'desc' }
      })
    },
    
    document: async (parent, { id }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      const document = await context.prisma.document.findFirst({
        where: {
          id,
          deletedAt: null,
          OR: [
            { ownerId: context.user.id },
            {
              collaborations: {
                some: { userId: context.user.id }
              }
            }
          ]
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } },
          organization: true
        }
      })
      
      if (!document) throw new Error('Document not found or access denied')
      return document
    }
  },
  
  Mutation: {
    createDocument: async (parent, { input }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      return await context.prisma.document.create({
        data: {
          title: input.title,
          type: input.type,
          content: input.content || {},
          ownerId: context.user.id,
          organizationId: input.organizationId,
          tags: input.tags || []
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } }
        }
      })
    },
    
    updateDocument: async (parent, { id, input }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      // Check permissions
      const existingDoc = await context.prisma.document.findFirst({
        where: {
          id,
          OR: [
            { ownerId: context.user.id },
            {
              collaborations: {
                some: { 
                  userId: context.user.id,
                  role: { in: ['owner', 'editor'] }
                }
              }
            }
          ]
        }
      })
      
      if (!existingDoc) throw new Error('Document not found or insufficient permissions')
      
      return await context.prisma.document.update({
        where: { id },
        data: {
          ...(input.title && { title: input.title }),
          ...(input.content && { content: input.content }),
          ...(input.status && { status: input.status }),
          ...(input.tags && { tags: input.tags }),
          updatedAt: new Date()
        },
        include: {
          owner: true,
          collaborations: { include: { user: true } }
        }
      })
    }
  }
}
```

#### **✅ Validation Checkpoint 2.2:**
```typescript
Acceptance Criteria:
- [ ] GraphQL endpoint responds correctly at `/api/graphql`
- [ ] All resolvers execute without errors and return expected data
- [ ] Authentication middleware blocks unauthorized access
- [ ] Complex queries are properly limited (max complexity: 1000)
- [ ] Error messages are informative but don't expose sensitive data
- [ ] Performance: <100ms for simple queries, <500ms for complex queries
- [ ] GraphQL playground accessible in development mode
- [ ] Rate limiting prevents abuse (100 requests/minute per user)
```

---

### **Milestone 2.3: Client-Side Apollo Integration**
**Timeline:** Days 12-14

#### **Deliverables:**
- [ ] Apollo Client configured with React Server Components support
- [ ] Replace all existing API calls with GraphQL operations
- [ ] Implement optimistic UI updates for better UX
- [ ] Configure intelligent caching strategy
- [ ] Implement comprehensive error handling
- [ ] Add loading states and skeleton components

#### **Apollo Client Setup:**
```typescript
// lib/apollo-client.ts
import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client'
import { setContext } from '@apollo/client/link/context'
import { registerApolloClient } from '@apollo/experimental-nextjs-app-support/rsc'

const httpLink = createHttpLink({
  uri: process.env.NEXT_PUBLIC_GRAPHQL_URL || 'http://localhost:3000/api/graphql'
})

const authLink = setContext((_, { headers }) => {
  return {
    headers: {
      ...headers,
      // Authentication will be handled by cookies
    }
  }
})

const { getClient } = registerApolloClient(() => {
  return new ApolloClient({
    cache: new InMemoryCache({
      typePolicies: {
        Document: {
          fields: {
            collaborators: {
              merge: false // Always replace the array
            }
          }
        },
        Query: {
          fields: {
            documents: {
              merge: false,
              // Cache policy for documents list
              keyArgs: ['filter']
            }
          }
        }
      }
    }),
    link: authLink.concat(httpLink),
    defaultOptions: {
      watchQuery: {
        errorPolicy: 'all'
      }
    }
  })
})

export { getClient }
```

#### **Client Provider Setup:**
```typescript
// components/providers/ApolloProvider.tsx
'use client'

import { ApolloProvider as BaseApolloProvider } from '@apollo/client'
import { PropsWithChildren } from 'react'
import { getClient } from '@/lib/apollo-client'

export function ApolloProvider({ children }: PropsWithChildren) {
  return (
    <BaseApolloProvider client={getClient()}>
      {children}
    </BaseApolloProvider>
  )
}
```

#### **GraphQL Operations:**
```typescript
// graphql/operations/documents.ts
import { gql } from '@apollo/client'

export const GET_DOCUMENTS = gql`
  query GetDocuments($filter: DocumentFilter) {
    documents(filter: $filter) {
      id
      title
      type
      status
      progress
      owner {
        id
        name
        email
      }
      collaborators {
        id
        name
        email
      }
      tags
      createdAt
      updatedAt
    }
  }
`

export const CREATE_DOCUMENT = gql`
  mutation CreateDocument($input: CreateDocumentInput!) {
    createDocument(input: $input) {
      id
      title
      type
      status
      owner {
        id
        name
        email
      }
      createdAt
    }
  }
`

export const UPDATE_DOCUMENT = gql`
  mutation UpdateDocument($id: ID!, $input: UpdateDocumentInput!) {
    updateDocument(id: $id, input: $input) {
      id
      title
      content
      status
      updatedAt
    }
  }
`
```

#### **Hook Integration:**
```typescript
// features/document-management/hooks/useDocuments.ts
import { useQuery, useMutation, useApolloClient } from '@apollo/client'
import { GET_DOCUMENTS, CREATE_DOCUMENT, UPDATE_DOCUMENT } from '@/graphql/operations/documents'

export function useDocuments(filter?: DocumentFilter) {
  const { data, loading, error, refetch } = useQuery(GET_DOCUMENTS, {
    variables: { filter },
    errorPolicy: 'all'
  })

  return {
    documents: data?.documents || [],
    loading,
    error,
    refetch
  }
}

export function useCreateDocument() {
  const client = useApolloClient()
  
  const [createDocument, { loading, error }] = useMutation(CREATE_DOCUMENT, {
    update: (cache, { data }) => {
      if (data?.createDocument) {
        // Update the documents list cache
        cache.modify({
          fields: {
            documents(existingDocs = []) {
              const newDocRef = cache.writeFragment({
                data: data.createDocument,
                fragment: gql`
                  fragment NewDocument on Document {
                    id
                    title
                    type
                    status
                    owner { id name email }
                    createdAt
                  }
                `
              })
              return [newDocRef, ...existingDocs]
            }
          }
        })
      }
    },
    // Optimistic response for instant UI updates
    optimisticResponse: (variables) => ({
      createDocument: {
        __typename: 'Document',
        id: `temp_${Date.now()}`,
        title: variables.input.title,
        type: variables.input.type,
        status: 'DRAFT',
        progress: 0,
        owner: {
          __typename: 'User',
          id: 'current_user',
          name: 'You',
          email: 'user@example.com'
        },
        collaborators: [],
        tags: variables.input.tags || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    })
  })

  return {
    createDocument,
    loading,
    error
  }
}
```

#### **Component Migration:**
```typescript
// features/document-management/components/DocumentDashboard.tsx
'use client'

import { useState } from 'react'
import { useDocuments, useCreateDocument } from '../hooks/useDocuments'

export default function DocumentDashboard() {
  const [filters, setFilters] = useState<DocumentFilter>({})
  const { documents, loading, error, refetch } = useDocuments(filters)
  const { createDocument, loading: creating } = useCreateDocument()

  const handleCreateDocument = async (input: CreateDocumentInput) => {
    try {
      await createDocument({
        variables: { input }
      })
      // Optimistic update handles UI immediately
      // Refetch happens automatically via cache update
    } catch (error) {
      console.error('Failed to create document:', error)
      // Show user-friendly error message
    }
  }

  if (loading) return <DocumentSkeleton />
  if (error) return <ErrorMessage error={error} onRetry={refetch} />

  return (
    <div className="document-dashboard">
      {/* Dashboard UI with real-time data */}
      {documents.map(doc => (
        <DocumentCard key={doc.id} document={doc} />
      ))}
    </div>
  )
}
```

#### **✅ Validation Checkpoint 2.3:**
```typescript
Acceptance Criteria:
- [ ] All features work with GraphQL (zero localStorage dependencies)
- [ ] UI updates instantly with optimistic responses
- [ ] Cache invalidation works correctly after mutations
- [ ] Loading states are smooth and responsive
- [ ] Error handling shows user-friendly messages and retry options
- [ ] No memory leaks in Apollo Client (tested with DevTools)
- [ ] Real-time updates work via polling/subscriptions
- [ ] Performance: <100ms for cached queries, <300ms for network queries
```

---

## 📁 **PHASE 3: File Storage with Cloudflare R2**
**Duration:** Days 15-18 | **Focus:** Scalable file storage and CDN

### **Milestone 3.1: R2 Integration Setup**
**Timeline:** Days 15-16

#### **Deliverables:**
- [ ] Cloudflare R2 bucket configured with proper CORS settings
- [ ] AWS SDK S3-compatible client integration
- [ ] Presigned URL generation for secure client uploads
- [ ] File type validation and size limits enforcement
- [ ] CDN distribution setup for global file access

#### **R2 Configuration:**
```typescript
// lib/cloudflare-r2.ts
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!
  }
})

const BUCKET_NAME = process.env.CLOUDFLARE_R2_BUCKET_NAME!
const CDN_URL = process.env.CLOUDFLARE_R2_CDN_URL!

// Allowed file types and size limits
const ALLOWED_FILE_TYPES = [
  'image/jpeg', 'image/png', 'image/webp',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/markdown', 'text/plain'
]
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export interface UploadUrlResponse {
  uploadUrl: string
  publicUrl: string
  expiresAt: Date
}

export async function generateUploadUrl(
  filename: string,
  contentType: string,
  userId: string
): Promise<UploadUrlResponse> {
  // Validate file type
  if (!ALLOWED_FILE_TYPES.includes(contentType)) {
    throw new Error(`File type ${contentType} not allowed`)
  }

  // Generate unique file key
  const fileExtension = filename.split('.').pop()
  const uniqueKey = `uploads/${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`

  // Generate presigned URL for upload
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: uniqueKey,
    ContentType: contentType,
    Metadata: {
      uploadedBy: userId,
      originalName: filename
    }
  })

  const uploadUrl = await getSignedUrl(r2Client, command, { expiresIn: 3600 }) // 1 hour
  const publicUrl = `${CDN_URL}/${uniqueKey}`
  const expiresAt = new Date(Date.now() + 3600 * 1000)

  return {
    uploadUrl,
    publicUrl,
    expiresAt
  }
}

export async function deleteFile(fileKey: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: BUCKET_NAME,
    Key: fileKey
  })
  
  await r2Client.send(command)
}
```

#### **GraphQL Integration:**
```typescript
// Add to schema.graphql
extend type Mutation {
  generateUploadUrl(filename: String!, contentType: String!): UploadUrlResponse!
}

// graphql/resolvers/fileResolvers.ts
export const fileResolvers = {
  Mutation: {
    generateUploadUrl: async (parent, { filename, contentType }, context: Context) => {
      if (!context.user) throw new Error('Authentication required')
      
      return await generateUploadUrl(filename, contentType, context.user.id)
    }
  }
}
```

#### **Client-Side Upload Component:**
```typescript
// components/FileUpload.tsx
'use client'

import { useState } from 'react'
import { useMutation, gql } from '@apollo/client'

const GENERATE_UPLOAD_URL = gql`
  mutation GenerateUploadUrl($filename: String!, $contentType: String!) {
    generateUploadUrl(filename: $filename, contentType: $contentType) {
      uploadUrl
      publicUrl
      expiresAt
    }
  }
`

interface FileUploadProps {
  onUploadComplete: (publicUrl: string) => void
  accept?: string
  maxSize?: number
}

export function FileUpload({ onUploadComplete, accept = "*/*", maxSize = 10485760 }: FileUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const [generateUploadUrl] = useMutation(GENERATE_UPLOAD_URL)

  const handleFileUpload = async (file: File) => {
    if (file.size > maxSize) {
      throw new Error(`File too large. Maximum size is ${Math.round(maxSize / 1024 / 1024)}MB`)
    }

    setUploading(true)
    setProgress(0)

    try {
      // 1. Get presigned upload URL
      const { data } = await generateUploadUrl({
        variables: {
          filename: file.name,
          contentType: file.type
        }
      })

      const { uploadUrl, publicUrl } = data.generateUploadUrl

      // 2. Upload file directly to R2
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type
        }
      })

      if (!uploadResponse.ok) {
        throw new Error('Upload failed')
      }

      // 3. Notify parent component
      onUploadComplete(publicUrl)
    } catch (error) {
      console.error('Upload error:', error)
      throw error
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  return (
    <div className="file-upload">
      <input
        type="file"
        accept={accept}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFileUpload(file)
        }}
        disabled={uploading}
      />
      
      {uploading && (
        <div className="upload-progress">
          <div className="progress-bar" style={{ width: `${progress}%` }} />
          <span>Uploading... {Math.round(progress)}%</span>
        </div>
      )}
    </div>
  )
}
```

#### **✅ Validation Checkpoint 3.1:**
```typescript
Acceptance Criteria:
- [ ] Files upload successfully to Cloudflare R2
- [ ] Presigned URLs expire properly after 1 hour
- [ ] Only allowed file types are accepted (.pdf, .docx, .md, images)
- [ ] File size limits enforced (10MB maximum)
- [ ] CDN serves files globally with <2s load time
- [ ] CORS settings allow uploads from your domain
- [ ] Upload progress tracking works correctly
- [ ] File metadata is properly stored (user, filename, timestamp)
```

---

### **Milestone 3.2: Document Export & Storage**
**Timeline:** Days 17-18

#### **Deliverables:**
- [ ] Playbook export to PDF functionality with R2 storage
- [ ] Markdown export with proper formatting
- [ ] File versioning system for document exports
- [ ] Thumbnail generation for uploaded images
- [ ] Access control for sensitive files

#### **Export Functionality:**
```typescript
// lib/document-export.ts
import { jsPDF } from 'jspdf'
import { uploadToR2 } from './cloudflare-r2'

export interface ExportOptions {
  format: 'pdf' | 'markdown'
  includeMetadata?: boolean
  includeComments?: boolean
}

export async function exportDocument(
  document: Document,
  options: ExportOptions,
  userId: string
): Promise<string> {
  switch (options.format) {
    case 'pdf':
      return await exportToPDF(document, options, userId)
    case 'markdown':
      return await exportToMarkdown(document, options, userId)
    default:
      throw new Error(`Unsupported export format: ${options.format}`)
  }
}

async function exportToPDF(
  document: Document,
  options: ExportOptions,
  userId: string
): Promise<string> {
  const pdf = new jsPDF()
  
  // Add title
  pdf.setFontSize(20)
  pdf.text(document.title, 20, 30)
  
  // Add metadata if requested
  if (options.includeMetadata) {
    pdf.setFontSize(10)
    pdf.text(`Created: ${document.createdAt.toLocaleDateString()}`, 20, 45)
    pdf.text(`Owner: ${document.owner.name}`, 20, 55)
    pdf.text(`Status: ${document.status}`, 20, 65)
  }
  
  // Add content
  pdf.setFontSize(12)
  let yPosition = options.includeMetadata ? 80 : 50
  
  if (document.content?.sections) {
    document.content.sections.forEach((section: any) => {
      // Section title
      pdf.setFontSize(16)
      pdf.text(section.title, 20, yPosition)
      yPosition += 15
      
      // Section content
      pdf.setFontSize(12)
      const lines = pdf.splitTextToSize(section.content, 170)
      pdf.text(lines, 20, yPosition)
      yPosition += lines.length * 7 + 10
      
      // Handle page breaks
      if (yPosition > 270) {
        pdf.addPage()
        yPosition = 30
      }
    })
  }
  
  // Generate PDF buffer
  const pdfBuffer = Buffer.from(pdf.output('arraybuffer'))
  
  // Upload to R2
  const filename = `${document.title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.pdf`
  const publicUrl = await uploadFileToR2(pdfBuffer, filename, 'application/pdf', userId)
  
  return publicUrl
}

async function exportToMarkdown(
  document: Document,
  options: ExportOptions,
  userId: string
): Promise<string> {
  let markdown = `# ${document.title}\n\n`
  
  // Add metadata
  if (options.includeMetadata) {
    markdown += `**Created:** ${document.createdAt.toLocaleDateString()}\n`
    markdown += `**Owner:** ${document.owner.name}\n`
    markdown += `**Status:** ${document.status}\n\n`
  }
  
  // Add content
  if (document.content?.sections) {
    document.content.sections.forEach((section: any) => {
      markdown += `## ${section.title}\n\n`
      markdown += `${section.content}\n\n`
      
      if (section.subsections) {
        section.subsections.forEach((subsection: any) => {
          markdown += `### ${subsection.title}\n\n`
          markdown += `${subsection.content}\n\n`
        })
      }
    })
  }
  
  // Upload to R2
  const filename = `${document.title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.md`
  const markdownBuffer = Buffer.from(markdown, 'utf8')
  const publicUrl = await uploadFileToR2(markdownBuffer, filename, 'text/markdown', userId)
  
  return publicUrl
}

async function uploadFileToR2(
  buffer: Buffer,
  filename: string,
  contentType: string,
  userId: string
): Promise<string> {
  const uniqueKey = `exports/${userId}/${Date.now()}-${filename}`
  
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: uniqueKey,
    Body: buffer,
    ContentType: contentType,
    Metadata: {
      exportedBy: userId,
      exportedAt: new Date().toISOString()
    }
  })
  
  await r2Client.send(command)
  
  return `${CDN_URL}/${uniqueKey}`
}
```

#### **GraphQL Schema Addition:**
```graphql
extend type Mutation {
  exportDocument(id: ID!, options: ExportOptionsInput!): ExportResult!
}

input ExportOptionsInput {
  format: ExportFormat!
  includeMetadata: Boolean
  includeComments: Boolean
}

enum ExportFormat {
  PDF
  MARKDOWN
}

type ExportResult {
  downloadUrl: String!
  expiresAt: DateTime!
  format: ExportFormat!
  fileSize: Int!
}
```

#### **✅ Validation Checkpoint 3.2:**
```typescript
Acceptance Criteria:
- [ ] PDF exports generate correctly with proper formatting
- [ ] Markdown exports maintain document structure
- [ ] Files are properly versioned and stored in R2
- [ ] Access control prevents unauthorized downloads
- [ ] Export process completes within 30 seconds for large documents
- [ ] Generated files match source document formatting
- [ ] Storage usage is tracked and monitored
- [ ] Export history is maintained for each document
```

---

## 🔐 **PHASE 4: Authentication & Security**
**Duration:** Days 19-25 | **Focus:** User management and security

### **Milestone 4.1: NextAuth.js Implementation**
**Timeline:** Days 19-21

#### **Deliverables:**
- [ ] NextAuth.js configured with Prisma adapter
- [ ] Email/password authentication with bcrypt hashing
- [ ] Google & GitHub OAuth providers configured
- [ ] User session management and persistence
- [ ] Profile management interface and API

#### **NextAuth Configuration:**
```typescript
// lib/auth.ts
import { NextAuthOptions } from 'next-auth'
import { PrismaAdapter } from '@next-auth/prisma-adapter'
import GoogleProvider from 'next-auth/providers/google'
import GitHubProvider from 'next-auth/providers/github'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from './prisma'

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    // Email/Password Authentication
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password required')
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email }
        })

        if (!user || !user.password) {
          throw new Error('User not found')
        }

        const isValidPassword = await bcrypt.compare(credentials.password, user.password)
        if (!isValidPassword) {
          throw new Error('Invalid password')
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image
        }
      }
    }),
    
    // OAuth Providers
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!
    }),
    
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!
    })
  ],
  
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60 // 30 days
  },
  
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.sub = user.id
      }
      return token
    },
    
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!
      }
      return session
    }
  },
  
  pages: {
    signIn: '/auth/signin',
    signUp: '/auth/signup',
    error: '/auth/error'
  },
  
  events: {
    async signIn({ user, account, profile }) {
      // Log successful sign-ins
      console.log(`User ${user.email} signed in via ${account?.provider}`)
    },
    
    async createUser({ user }) {
      // Welcome email or onboarding logic
      console.log(`New user created: ${user.email}`)
      
      // Create default organization for new users
      await prisma.organization.create({
        data: {
          name: `${user.name || user.email}'s Workspace`,
          ownerId: user.id
        }
      })
    }
  }
}
```

#### **User Registration API:**
```typescript
// app/api/auth/register/route.ts
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email required'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and number')
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, password } = RegisterSchema.parse(body)
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })
    
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      )
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)
    
    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        emailVerified: null // Will be set when email is verified
      }
    })
    
    return NextResponse.json({
      message: 'User created successfully',
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    })
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

#### **Authentication Components:**
```typescript
// components/auth/SignInForm.tsx
'use client'

import { useState } from 'react'
import { signIn, getSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function SignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false
      })
      
      if (result?.error) {
        setError('Invalid email or password')
      } else if (result?.ok) {
        router.push('/dashboard')
      }
    } catch (error) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  
  const handleOAuthSignIn = (provider: 'google' | 'github') => {
    signIn(provider, { callbackUrl: '/dashboard' })
  }
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Sign In</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
        
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
          </div>
        </div>
        
        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => handleOAuthSignIn('google')}
          >
            Continue with Google
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => handleOAuthSignIn('github')}
          >
            Continue with GitHub
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
```

#### **✅ Validation Checkpoint 4.1:**
```typescript
Acceptance Criteria:
- [ ] Users can register with email/password (8+ chars, complexity requirements)
- [ ] OAuth login works seamlessly with Google/GitHub
- [ ] Sessions persist correctly across browser refreshes
- [ ] Password reset functionality works via email
- [ ] User profiles can be updated (name, email, password)
- [ ] Session security: httpOnly cookies, CSRF protection enabled
- [ ] Failed login attempts are properly throttled
- [ ] User creation automatically creates default organization
```

---

### **Milestone 4.2: Authorization & Permissions**
**Timeline:** Days 22-23

#### **Deliverables:**
- [ ] Role-based access control system (Owner, Editor, Viewer)
- [ ] Document-level permissions and sharing
- [ ] Organization-level access control
- [ ] GraphQL authorization middleware
- [ ] UI permission-based rendering and feature hiding

#### **Permission System Schema:**
```sql
-- Add to Prisma schema
model UserOrganization {
  id           String   @id @default(cuid())
  userId       String
  organizationId String
  role         OrgRole  @default(MEMBER)
  joinedAt     DateTime @default(now())
  
  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  organization Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  
  @@unique([userId, organizationId])
}

model DocumentPermission {
  id           String     @id @default(cuid())
  userId       String
  documentId   String
  permission   DocPermission @default(VIEWER)
  grantedBy    String
  grantedAt    DateTime   @default(now())
  
  user         User       @relation("DocumentPermissions", fields: [userId], references: [id], onDelete: Cascade)
  document     Document   @relation("DocumentPermissions", fields: [documentId], references: [id], onDelete: Cascade)
  granter      User       @relation("GrantedPermissions", fields: [grantedBy], references: [id])
  
  @@unique([userId, documentId])
}

enum OrgRole {
  OWNER
  ADMIN
  MEMBER
}

enum DocPermission {
  OWNER
  EDITOR
  COMMENTER
  VIEWER
}
```

#### **Permission Utilities:**
```typescript
// lib/permissions.ts
import { prisma } from './prisma'

export interface PermissionContext {
  userId: string
  organizationId?: string
  documentId?: string
}

export async function checkOrganizationPermission(
  userId: string,
  organizationId: string,
  requiredRole: 'OWNER' | 'ADMIN' | 'MEMBER' = 'MEMBER'
): Promise<boolean> {
  const membership = await prisma.userOrganization.findFirst({
    where: {
      userId,
      organizationId
    }
  })
  
  if (!membership) return false
  
  const roleHierarchy = { OWNER: 3, ADMIN: 2, MEMBER: 1 }
  return roleHierarchy[membership.role] >= roleHierarchy[requiredRole]
}

export async function checkDocumentPermission(
  userId: string,
  documentId: string,
  requiredPermission: 'OWNER' | 'EDITOR' | 'COMMENTER' | 'VIEWER' = 'VIEWER'
): Promise<boolean> {
  // Check if user is document owner
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      ownerId: userId
    }
  })
  
  if (document) return true
  
  // Check explicit permissions
  const permission = await prisma.documentPermission.findFirst({
    where: {
      userId,
      documentId
    }
  })
  
  if (!permission) return false
  
  const permissionHierarchy = { OWNER: 4, EDITOR: 3, COMMENTER: 2, VIEWER: 1 }
  return permissionHierarchy[permission.permission] >= permissionHierarchy[requiredPermission]
}

export async function getUserDocuments(userId: string) {
  return await prisma.document.findMany({
    where: {
      OR: [
        { ownerId: userId },
        {
          permissions: {
            some: { userId }
          }
        }
      ],
      deletedAt: null
    },
    include: {
      owner: true,
      permissions: {
        include: { user: true }
      }
    }
  })
}
```

#### **GraphQL Authorization Middleware:**
```typescript
// graphql/middleware/authorization.ts
import { Context } from '../context'
import { checkDocumentPermission, checkOrganizationPermission } from '@/lib/permissions'

export function requireAuth(next: any) {
  return (root: any, args: any, context: Context, info: any) => {
    if (!context.user) {
      throw new Error('Authentication required')
    }
    return next(root, args, context, info)
  }
}

export function requireDocumentPermission(permission: 'OWNER' | 'EDITOR' | 'COMMENTER' | 'VIEWER') {
  return (next: any) => {
    return async (root: any, args: any, context: Context, info: any) => {
      if (!context.user) {
        throw new Error('Authentication required')
      }
      
      const documentId = args.id || args.documentId
      if (!documentId) {
        throw new Error('Document ID required')
      }
      
      const hasPermission = await checkDocumentPermission(
        context.user.id,
        documentId,
        permission
      )
      
      if (!hasPermission) {
        throw new Error('Insufficient permissions')
      }
      
      return next(root, args, context, info)
    }
  }
}

// Usage in resolvers
export const documentResolvers = {
  Query: {
    document: requireAuth(requireDocumentPermission('VIEWER')((parent, args, context) => {
      // Resolver logic here - user already authorized
    }))
  },
  
  Mutation: {
    updateDocument: requireAuth(requireDocumentPermission('EDITOR')((parent, args, context) => {
      // Only editors and owners can update
    })),
    
    deleteDocument: requireAuth(requireDocumentPermission('OWNER')((parent, args, context) => {
      // Only owners can delete
    }))
  }
}
```

#### **Permission-Based UI Components:**
```typescript
// components/PermissionGate.tsx
'use client'

import { useSession } from 'next-auth/react'
import { useQuery, gql } from '@apollo/client'

const CHECK_PERMISSION = gql`
  query CheckPermission($documentId: ID!, $permission: String!) {
    hasDocumentPermission(documentId: $documentId, permission: $permission)
  }
`

interface PermissionGateProps {
  documentId?: string
  permission: 'OWNER' | 'EDITOR' | 'COMMENTER' | 'VIEWER'
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function PermissionGate({ 
  documentId, 
  permission, 
  children, 
  fallback = null 
}: PermissionGateProps) {
  const { data: session } = useSession()
  
  const { data, loading } = useQuery(CHECK_PERMISSION, {
    variables: { documentId, permission },
    skip: !session?.user || !documentId
  })
  
  if (!session?.user || loading) return <>{fallback}</>
  
  if (!data?.hasDocumentPermission) return <>{fallback}</>
  
  return <>{children}</>
}

// Usage
<PermissionGate documentId={docId} permission="EDITOR">
  <Button onClick={handleEdit}>Edit Document</Button>
</PermissionGate>
```

#### **✅ Validation Checkpoint 4.2:**
```typescript
Acceptance Criteria:
- [ ] Users can only access documents they own or have been granted access to
- [ ] Shared documents respect permission levels (viewer can't edit)
- [ ] GraphQL API blocks unauthorized operations at resolver level
- [ ] UI conditionally renders features based on user permissions
- [ ] Organization admin users can manage member permissions
- [ ] Permission changes take effect immediately across all sessions
- [ ] Audit log tracks all permission changes
- [ ] Document sharing works via email invitations
```

---

### **Milestone 4.3: Security Hardening**
**Timeline:** Days 24-25

#### **Deliverables:**
- [ ] Comprehensive input sanitization with Zod validation
- [ ] GraphQL query complexity limiting and depth limiting
- [ ] Rate limiting implementation with Redis/memory store
- [ ] Security headers configuration
- [ ] Audit logging for all sensitive operations

#### **Input Validation & Sanitization:**
```typescript
// lib/validation.ts
import { z } from 'zod'
import DOMPurify from 'isomorphic-dompurify'

// Base validation schemas
export const BaseSchemas = {
  id: z.string().uuid('Invalid ID format'),
  email: z.string().email('Invalid email format'),
  name: z.string().min(1, 'Name required').max(100, 'Name too long'),
  title: z.string().min(1, 'Title required').max(500, 'Title too long'),
  description: z.string().max(2000, 'Description too long').optional(),
  content: z.any().refine((val) => {
    // Sanitize any HTML content
    if (typeof val === 'string') {
      return DOMPurify.sanitize(val)
    }
    return val
  })
}

// Document validation
export const DocumentValidation = {
  create: z.object({
    title: BaseSchemas.title,
    type: z.enum(['PLAYBOOK', 'WORKSTREAM', 'POLICY', 'STRATEGY']),
    content: BaseSchemas.content.optional(),
    organizationId: BaseSchemas.id,
    tags: z.array(z.string().max(50)).max(10).optional()
  }),
  
  update: z.object({
    title: BaseSchemas.title.optional(),
    content: BaseSchemas.content.optional(),
    status: z.enum(['DRAFT', 'REVIEW', 'ACTIVE', 'UPDATING', 'ARCHIVED']).optional(),
    tags: z.array(z.string().max(50)).max(10).optional()
  })
}

// User validation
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
    name: BaseSchemas.name.optional(),
    email: BaseSchemas.email.optional()
  })
}

export function sanitizeInput<T>(schema: z.ZodSchema<T>, data: unknown): T {
  return schema.parse(data)
}
```

#### **GraphQL Security:**
```typescript
// graphql/security/queryComplexity.ts
import { fieldExtensionsEstimator, getComplexity, simpleEstimator } from 'graphql-query-complexity'
import { separateOperations } from 'graphql'

export const queryComplexityPlugin = {
  requestDidStart() {
    return {
      didResolveOperation({ request, document }) {
        const complexity = getComplexity({
          estimators: [
            fieldExtensionsEstimator(),
            simpleEstimator({
              maximumComplexity: 1000,
              scalar: 1,
              object: 2,
              list: 10,
              introspection: 100
            })
          ],
          maximumComplexity: 1000,
          variables: request.variables,
          document
        })
        
        console.log('Query complexity:', complexity)
        
        if (complexity > 1000) {
          throw new Error(`Query too complex: ${complexity}. Maximum allowed: 1000`)
        }
      }
    }
  }
}

// Query depth limiting
export const depthLimitPlugin = {
  requestDidStart() {
    return {
      didResolveOperation({ request, document }) {
        const maxDepth = 10
        const depth = getDepth(document)
        
        if (depth > maxDepth) {
          throw new Error(`Query too deep: ${depth}. Maximum allowed: ${maxDepth}`)
        }
      }
    }
  }
}

function getDepth(document: any): number {
  // Implementation to calculate query depth
  // This would traverse the AST and find the maximum nesting level
  return 0 // Simplified for example
}
```

#### **Rate Limiting:**
```typescript
// lib/rateLimit.ts
import { NextRequest } from 'next/server'

interface RateLimitConfig {
  windowMs: number
  maxRequests: number
  keyGenerator?: (req: NextRequest) => string
}

class InMemoryStore {
  private store = new Map<string, { count: number; resetTime: number }>()
  
  increment(key: string): { count: number; resetTime: number } {
    const now = Date.now()
    const existing = this.store.get(key)
    
    if (!existing || now > existing.resetTime) {
      const resetTime = now + (60 * 1000) // 1 minute window
      this.store.set(key, { count: 1, resetTime })
      return { count: 1, resetTime }
    }
    
    existing.count++
    this.store.set(key, existing)
    return existing
  }
  
  reset(key: string): void {
    this.store.delete(key)
  }
}

const store = new InMemoryStore()

export function rateLimit(config: RateLimitConfig) {
  return (req: NextRequest) => {
    const key = config.keyGenerator ? 
      config.keyGenerator(req) : 
      req.ip || req.headers.get('x-forwarded-for') || 'anonymous'
    
    const { count, resetTime } = store.increment(key)
    
    if (count > config.maxRequests) {
      throw new Error(`Rate limit exceeded. Try again after ${new Date(resetTime).toISOString()}`)
    }
    
    return {
      limit: config.maxRequests,
      remaining: Math.max(0, config.maxRequests - count),
      reset: resetTime
    }
  }
}

// Usage in API routes
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100, // 100 requests per minute per IP
  keyGenerator: (req) => {
    // Rate limit by user if authenticated, otherwise by IP
    const userHeader = req.headers.get('x-user-id')
    return userHeader || req.ip || 'anonymous'
  }
})
```

#### **Security Headers:**
```typescript
// middleware.ts
import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from './lib/rateLimit'

export function middleware(request: NextRequest) {
  const response = NextResponse.next()
  
  // Security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' https:; connect-src 'self' https:;"
  )
  
  // Rate limiting for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    try {
      const rateLimitResult = rateLimit({
        windowMs: 60 * 1000,
        maxRequests: 100
      })(request)
      
      response.headers.set('X-RateLimit-Limit', rateLimitResult.limit.toString())
      response.headers.set('X-RateLimit-Remaining', rateLimitResult.remaining.toString())
      response.headers.set('X-RateLimit-Reset', new Date(rateLimitResult.reset).toISOString())
      
    } catch (error) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }
  }
  
  return response
}

export const config = {
  matcher: [
    '/api/:path*',
    '/((?!_next/static|_next/image|favicon.ico).*)'
  ]
}
```

#### **Audit Logging:**
```typescript
// lib/audit.ts
import { prisma } from './prisma'

export interface AuditLogEntry {
  userId: string
  action: string
  resourceType: 'DOCUMENT' | 'WORKSTREAM' | 'USER' | 'ORGANIZATION'
  resourceId: string
  metadata?: Record<string, any>
  ipAddress?: string
  userAgent?: string
}

export async function createAuditLog(entry: AuditLogEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: entry.userId,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId,
        metadata: entry.metadata || {},
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
        timestamp: new Date()
      }
    })
  } catch (error) {
    console.error('Failed to create audit log:', error)
    // Don't throw - audit logging shouldn't break the main operation
  }
}

// Usage in resolvers
export const auditedDocumentResolvers = {
  Mutation: {
    updateDocument: async (parent, args, context: Context) => {
      const result = await updateDocumentLogic(args, context)
      
      // Log the action
      await createAuditLog({
        userId: context.user!.id,
        action: 'UPDATE_DOCUMENT',
        resourceType: 'DOCUMENT',
        resourceId: args.id,
        metadata: {
          updatedFields: Object.keys(args.input),
          documentTitle: result.title
        },
        ipAddress: context.req.ip,
        userAgent: context.req.headers.get('user-agent')
      })
      
      return result
    }
  }
}
```

#### **✅ Validation Checkpoint 4.3:**
```typescript
Acceptance Criteria:
- [ ] All user inputs are validated and sanitized (no XSS possible)
- [ ] Complex GraphQL queries are limited and blocked appropriately
- [ ] Rate limiting prevents API abuse (100 requests/minute per user)
- [ ] Security headers pass online security scanners (securityheaders.com)
- [ ] All sensitive operations (create, update, delete) are logged
- [ ] SQL injection prevention verified through testing
- [ ] Authentication tokens are properly secured (httpOnly, secure)
- [ ] File upload security prevents malicious file execution
```

---

## ⚡ **PHASE 5: Performance & Production Readiness**
**Duration:** Days 26-30 | **Focus:** Optimization and deployment

### **Milestone 5.1: Caching & Optimization**
**Timeline:** Days 26-27

#### **Deliverables:**
- [ ] Apollo Client caching strategy optimized for your app
- [ ] Next.js Static Generation (ISG) for public and semi-static content
- [ ] Cloudflare CDN caching properly configured
- [ ] Database query optimization with proper indexes
- [ ] Bundle size optimization and code splitting

#### **Apollo Client Caching Strategy:**
```typescript
// lib/apollo-cache.ts
import { InMemoryCache, makeVar } from '@apollo/client'

// Reactive variables for client-side state
export const currentUserVar = makeVar<User | null>(null)
export const notificationsVar = makeVar<Notification[]>([])

export const cache = new InMemoryCache({
  typePolicies: {
    Query: {
      fields: {
        documents: {
          keyArgs: ['filter', ['status', 'type', 'organizationId']],
          merge(existing = [], incoming) {
            // Handle pagination if implemented
            return incoming
          }
        },
        
        document: {
          merge: true
        }
      }
    },
    
    Document: {
      fields: {
        collaborators: {
          merge: false // Always replace the array completely
        },
        
        content: {
          merge: true // Deep merge content objects
        }
      }
    },
    
    User: {
      keyFields: ['id'],
      fields: {
        organizations: {
          merge: false
        }
      }
    },
    
    Organization: {
      keyFields: ['id']
    }
  }
})

// Cache policies for different operations
export const cacheConfig = {
  // Cache for 5 minutes, background refetch
  shortLived: {
    fetchPolicy: 'cache-first' as const,
    nextFetchPolicy: 'cache-and-network' as const
  },
  
  // Cache for 1 hour, no background refetch
  longLived: {
    fetchPolicy: 'cache-first' as const,
    nextFetchPolicy: 'cache-first' as const
  },
  
  // Always fetch fresh data
  realTime: {
    fetchPolicy: 'network-only' as const
  }
}
```

#### **Next.js ISR Configuration:**
```typescript
// app/public/[slug]/page.tsx - Public document pages
export async function generateStaticParams() {
  const publicDocuments = await prisma.document.findMany({
    where: {
      isPublic: true,
      status: 'ACTIVE'
    },
    select: { slug: true }
  })
  
  return publicDocuments.map(doc => ({
    slug: doc.slug
  }))
}

export const revalidate = 3600 // Revalidate every hour

export default async function PublicDocumentPage({ 
  params 
}: { 
  params: { slug: string } 
}) {
  const document = await getPublicDocument(params.slug)
  
  if (!document) {
    notFound()
  }
  
  return <PublicDocumentView document={document} />
}

// Database query optimization
async function getPublicDocument(slug: string) {
  return await prisma.document.findFirst({
    where: {
      slug,
      isPublic: true,
      status: 'ACTIVE'
    },
    include: {
      owner: {
        select: { name: true, image: true } // Only needed fields
      }
    }
  })
}
```

#### **Database Optimization:**
```sql
-- Performance indexes for common queries
CREATE INDEX CONCURRENTLY idx_documents_owner_status ON documents(owner_id, status) WHERE deleted_at IS NULL;
CREATE INDEX CONCURRENTLY idx_documents_org_type ON documents(organization_id, type) WHERE deleted_at IS NULL;
CREATE INDEX CONCURRENTLY idx_documents_search ON documents USING gin(to_tsvector('english', title || ' ' || COALESCE(content->>'text', '')));
CREATE INDEX CONCURRENTLY idx_workstreams_owner_status ON workstreams(owner_id, status);
CREATE INDEX CONCURRENTLY idx_collaborations_user_doc ON collaborations(user_id, document_id);

-- Query optimization examples
-- BEFORE: N+1 query problem
documents.forEach(doc => {
  const collaborators = await getCollaborators(doc.id) // N queries!
})

-- AFTER: Single query with includes
const documents = await prisma.document.findMany({
  include: {
    collaborations: {
      include: { user: true }
    }
  }
})
```

#### **Bundle Optimization:**
```typescript
// next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Bundle analyzer
  bundleAnalyzer: {
    enabled: process.env.ANALYZE === 'true'
  },
  
  // Compression
  compress: true,
  
  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384]
  },
  
  // Experimental features for performance
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons']
  },
  
  // Webpack optimization
  webpack: (config, { dev, isServer }) => {
    if (!dev && !isServer) {
      config.optimization.splitChunks.cacheGroups = {
        ...config.optimization.splitChunks.cacheGroups,
        apollo: {
          name: 'apollo',
          test: /[\\/]node_modules[\\/](@apollo|graphql)/,
          chunks: 'all',
          priority: 10
        },
        ui: {
          name: 'ui',
          test: /[\\/]node_modules[\\/](@radix-ui|@headlessui)/,
          chunks: 'all',
          priority: 9
        }
      }
    }
    return config
  }
}
```

#### **Component Optimization:**
```typescript
// components/optimized/DocumentList.tsx
import { memo, useMemo } from 'react'
import { DocumentCard } from './DocumentCard'

interface DocumentListProps {
  documents: Document[]
  filter: DocumentFilter
  onDocumentClick: (id: string) => void
}

export const DocumentList = memo(function DocumentList({ 
  documents, 
  filter, 
  onDocumentClick 
}: DocumentListProps) {
  // Memoize filtered results
  const filteredDocuments = useMemo(() => {
    return documents.filter(doc => {
      if (filter.status && !filter.status.includes(doc.status)) return false
      if (filter.type && !filter.type.includes(doc.type)) return false
      if (filter.search && !doc.title.toLowerCase().includes(filter.search.toLowerCase())) return false
      return true
    })
  }, [documents, filter])
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {filteredDocuments.map(doc => (
        <DocumentCard
          key={doc.id}
          document={doc}
          onDocumentClick={onDocumentClick}
        />
      ))}
    </div>
  )
})

// Optimized card component
export const DocumentCard = memo(function DocumentCard({ 
  document, 
  onDocumentClick 
}: DocumentCardProps) {
  return (
    <Card onClick={() => onDocumentClick(document.id)}>
      {/* Card content */}
    </Card>
  )
})
```

#### **✅ Validation Checkpoint 5.1:**
```typescript
Acceptance Criteria:
- [ ] Page load times <2s (measured with Lighthouse score >90)
- [ ] GraphQL queries are properly cached (check Network tab)
- [ ] Static pages serve from CDN in <500ms globally
- [ ] Database queries use proper indexes (check query plans)
- [ ] Bundle size <1MB for initial load (check webpack-bundle-analyzer)
- [ ] Images are optimized and served in modern formats (WebP/AVIF)
- [ ] Code splitting works correctly (lazy loading of features)
- [ ] Memory usage stable during extended use (no leaks)
```

---

### **Milestone 5.2: Monitoring & Error Handling**
**Timeline:** Days 28-29

#### **Deliverables:**
- [ ] Comprehensive error tracking with Sentry integration
- [ ] Performance monitoring and alerting
- [ ] Health check endpoints for uptime monitoring
- [ ] User-friendly error pages and fallbacks
- [ ] Graceful degradation for offline scenarios

#### **Error Tracking Setup:**
```typescript
// lib/monitoring.ts
import * as Sentry from '@sentry/nextjs'

// Sentry configuration
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  
  // Performance monitoring
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  
  // Error filtering
  beforeSend(event, hint) {
    // Don't send certain errors to Sentry
    const error = hint.originalException
    
    if (error instanceof Error) {
      // Filter out rate limiting errors
      if (error.message.includes('Rate limit exceeded')) {
        return null
      }
      
      // Filter out authentication errors (expected)
      if (error.message.includes('Authentication required')) {
        return null
      }
    }
    
    return event
  },
  
  // User context
  beforeSendTransaction(transaction) {
    // Add user context if available
    const user = getCurrentUser()
    if (user) {
      Sentry.setUser({
        id: user.id,
        email: user.email
      })
    }
    
    return transaction
  }
})

// Custom error classes
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public isOperational: boolean = true
  ) {
    super(message)
    this.name = this.constructor.name
    Error.captureStackTrace(this, this.constructor)
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public details?: any) {
    super(message, 'VALIDATION_ERROR', 400)
    this.details = details
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 'NOT_FOUND', 404)
  }
}

export class PermissionError extends AppError {
  constructor(action: string) {
    super(`Permission denied for ${action}`, 'PERMISSION_DENIED', 403)
  }
}
```

#### **Error Boundaries:**
```typescript
// components/ErrorBoundary.tsx
'use client'

import { Component, ErrorInfo, ReactNode } from 'react'
import * as Sentry from '@sentry/nextjs'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo)
    
    // Report to Sentry
    Sentry.withScope((scope) => {
      scope.setTag('errorBoundary', true)
      scope.setContext('errorInfo', errorInfo)
      Sentry.captureException(error)
    })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <Card className="m-8">
          <CardHeader>
            <CardTitle>Something went wrong</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4">
              We're sorry, but something unexpected happened. The error has been reported and we'll fix it soon.
            </p>
            
            <div className="space-x-2">
              <Button 
                onClick={() => this.setState({ hasError: false, error: undefined })}
                variant="outline"
              >
                Try Again
              </Button>
              
              <Button 
                onClick={() => window.location.reload()}
              >
                Reload Page
              </Button>
            </div>
            
            {process.env.NODE_ENV === 'development' && (
              <details className="mt-4">
                <summary>Error Details (dev only)</summary>
                <pre className="text-xs mt-2 bg-gray-100 p-2 rounded">
                  {this.state.error?.stack}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>
      )
    }

    return this.props.children
  }
}
```

#### **Health Check Endpoints:**
```typescript
// app/api/health/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const healthCheck = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    checks: {
      database: 'unknown',
      redis: 'unknown'
    }
  }

  try {
    // Database health check
    await prisma.$queryRaw`SELECT 1`
    healthCheck.checks.database = 'healthy'
  } catch (error) {
    healthCheck.status = 'error'
    healthCheck.checks.database = 'unhealthy'
  }

  // TODO: Redis health check when implemented
  healthCheck.checks.redis = 'not_configured'

  const statusCode = healthCheck.status === 'ok' ? 200 : 503

  return NextResponse.json(healthCheck, { status: statusCode })
}

// app/api/metrics/route.ts - Basic metrics endpoint
export async function GET() {
  try {
    const metrics = {
      users: await prisma.user.count(),
      documents: await prisma.document.count({
        where: { deletedAt: null }
      }),
      organizations: await prisma.organization.count(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString()
    }

    return NextResponse.json(metrics)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch metrics' },
      { status: 500 }
    )
  }
}
```

#### **Graceful Error Handling:**
```typescript
// components/ErrorFallbacks.tsx
export function DocumentListError({ 
  error, 
  onRetry 
}: { 
  error: Error
  onRetry: () => void 
}) {
  return (
    <Card className="p-8 text-center">
      <div className="text-muted-foreground mb-4">
        <FileX className="h-12 w-12 mx-auto mb-2" />
        <h3 className="text-lg font-medium text-foreground">Unable to load documents</h3>
        <p>There was a problem loading your documents. Please try again.</p>
      </div>
      
      <div className="space-x-2">
        <Button onClick={onRetry}>
          Try Again
        </Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Refresh Page
        </Button>
      </div>
    </Card>
  )
}

export function NetworkError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="fixed bottom-4 right-4 bg-destructive text-destructive-foreground p-4 rounded-lg shadow-lg">
      <div className="flex items-center gap-2">
        <WifiOff className="h-5 w-5" />
        <div>
          <p className="font-medium">Connection lost</p>
          <p className="text-sm">Check your internet connection</p>
        </div>
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      </div>
    </div>
  )
}

// Hook for network status
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true)
  
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])
  
  return isOnline
}
```

#### **✅ Validation Checkpoint 5.2:**
```typescript
Acceptance Criteria:
- [ ] All JavaScript errors are captured and reported to Sentry
- [ ] Performance metrics are tracked and alerted on degradation
- [ ] Health check endpoints respond within 100ms
- [ ] Users see helpful error messages instead of technical errors
- [ ] App gracefully handles network disconnections and reconnections
- [ ] Error boundaries prevent complete app crashes
- [ ] Critical errors trigger immediate notifications
- [ ] Error rates and performance metrics are monitored continuously
```

---

### **Milestone 5.3: Production Deployment**
**Timeline:** Day 30

#### **Deliverables:**
- [ ] Environment variables and secrets properly configured
- [ ] Production database migration and seed data
- [ ] SSL certificates configured and auto-renewing
- [ ] Custom domain setup with proper DNS configuration
- [ ] Backup and disaster recovery procedures documented

#### **Environment Configuration:**
```bash
# .env.production
# Database
DATABASE_URL="postgresql://username:password@host:port/database?sslmode=require"

# Authentication
NEXTAUTH_URL="https://yourdomain.com"
NEXTAUTH_SECRET="your-generated-secret-key"

# OAuth Providers
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
GITHUB_CLIENT_ID="your-github-client-id"
GITHUB_CLIENT_SECRET="your-github-client-secret"

# Cloudflare R2
CLOUDFLARE_ACCOUNT_ID="your-account-id"
CLOUDFLARE_R2_ACCESS_KEY_ID="your-access-key"
CLOUDFLARE_R2_SECRET_ACCESS_KEY="your-secret-key"
CLOUDFLARE_R2_BUCKET_NAME="your-bucket-name"
CLOUDFLARE_R2_CDN_URL="https://your-cdn-domain.com"

# Monitoring
SENTRY_DSN="your-sentry-dsn"

# GraphQL
NEXT_PUBLIC_GRAPHQL_URL="https://yourdomain.com/api/graphql"
```

#### **Deployment Script:**
```bash
#!/bin/bash
# deploy.sh

set -e

echo "🚀 Starting production deployment..."

# 1. Build the application
echo "📦 Building application..."
npm run build

# 2. Run database migrations
echo "🗃️ Running database migrations..."
npx prisma migrate deploy

# 3. Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# 4. Seed production data if needed
echo "🌱 Seeding production data..."
npx prisma db seed

# 5. Validate deployment
echo "✅ Validating deployment..."
curl -f https://yourdomain.com/api/health || exit 1

echo "🎉 Deployment successful!"
```

#### **Vercel Configuration:**
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "installCommand": "npm install",
  "devCommand": "npm run dev",
  "env": {
    "DATABASE_URL": "@database-url",
    "NEXTAUTH_SECRET": "@nextauth-secret",
    "GOOGLE_CLIENT_ID": "@google-client-id",
    "GOOGLE_CLIENT_SECRET": "@google-client-secret",
    "CLOUDFLARE_R2_ACCESS_KEY_ID": "@r2-access-key",
    "CLOUDFLARE_R2_SECRET_ACCESS_KEY": "@r2-secret-key"
  },
  "functions": {
    "app/api/graphql/route.js": {
      "maxDuration": 30
    }
  },
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "no-cache, no-store, must-revalidate"
        }
      ]
    }
  ]
}
```

#### **Database Backup Strategy:**
```sql
-- Set up automated backups on Neon
-- This is typically done through the Neon console, but here's the strategy:

-- 1. Point-in-time recovery (automatically enabled)
-- 2. Regular automated backups
-- 3. Cross-region backup replication

-- Backup validation query
SELECT 
  schemaname,
  tablename,
  n_tup_ins as inserts,
  n_tup_upd as updates,
  n_tup_del as deletes
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_tup_ins + n_tup_upd + n_tup_del DESC;
```

#### **Monitoring Setup:**
```typescript
// scripts/setup-monitoring.ts
import { createAlertsConfig } from './monitoring-config'

async function setupProductionMonitoring() {
  // 1. Configure uptime monitoring
  const uptimeConfig = {
    url: 'https://yourdomain.com/api/health',
    interval: 60, // seconds
    regions: ['us-east', 'eu-west', 'ap-southeast']
  }
  
  // 2. Set up performance alerts
  const performanceAlerts = {
    responseTime: {
      threshold: 2000, // ms
      severity: 'warning'
    },
    errorRate: {
      threshold: 0.05, // 5%
      severity: 'critical'
    }
  }
  
  // 3. Database monitoring
  const dbAlerts = {
    connectionCount: {
      threshold: 80, // % of max connections
      severity: 'warning'
    },
    queryTime: {
      threshold: 1000, // ms
      severity: 'warning'
    }
  }
  
  console.log('Monitoring configured:', {
    uptimeConfig,
    performanceAlerts,
    dbAlerts
  })
}

setupProductionMonitoring()
```

#### **✅ Validation Checkpoint 5.3:**
```typescript
Acceptance Criteria:
- [ ] Production application loads without errors at custom domain
- [ ] All environment variables are properly secured and configured
- [ ] Database migrations run successfully in production
- [ ] SSL certificate is valid and auto-renewing
- [ ] DNS configuration routes traffic correctly
- [ ] Automated backups are configured and tested
- [ ] Monitoring alerts are configured and functional
- [ ] Error tracking reports errors to correct channels
- [ ] Performance monitoring shows healthy metrics
- [ ] Rollback procedure tested and documented
```

---

## 📊 **Success Metrics & Monitoring Dashboard**

### **Free Tier Resource Monitoring**
```typescript
// Real-time monitoring of free tier usage
const resourceMonitoring = {
  neon: {
    storage: '450MB / 500MB', // 90% usage warning
    compute: '35 hours / 50 hours', // Monthly limit tracking
    connections: '15 / 50' // Current connections
  },
  
  cloudflareR2: {
    storage: '7.2GB / 10GB', // 72% usage
    classA: '750K / 1M', // Upload operations
    classB: '8.5M / 10M' // Download operations
  },
  
  vercel: {
    compute: '45 hours / 60 hours', // Function execution time
    bandwidth: '85GB / 100GB', // Monthly transfer
    deployments: '15 / 100' // Monthly deployments
  }
}

// Automated alerts when approaching limits
const alertThresholds = {
  neonStorage: 90, // Alert at 90% usage
  r2Storage: 80,   // Alert at 80% usage
  vercelCompute: 85 // Alert at 85% usage
}
```

### **Performance KPIs**
```typescript
const performanceMetrics = {
  // Core Web Vitals
  lcp: '<2.5s', // Largest Contentful Paint
  fid: '<100ms', // First Input Delay  
  cls: '<0.1', // Cumulative Layout Shift
  
  // Custom metrics
  apiResponseTime: {
    p50: '<100ms',
    p95: '<500ms',
    p99: '<1000ms'
  },
  
  // Database performance
  dbQueryTime: {
    average: '<50ms',
    slowQueries: '<1%'
  },
  
  // User experience
  pageLoadTime: '<2s',
  timeToInteractive: '<3s',
  bounceRate: '<30%'
}
```

### **Business Validation KPIs**
```typescript
const businessMetrics = {
  userEngagement: {
    dailyActiveUsers: 50,
    weeklyActiveUsers: 200,
    monthlyActiveUsers: 500,
    averageSessionDuration: '15 minutes'
  },
  
  contentCreation: {
    documentsCreated: 1000,
    playbooksGenerated: 250,
    workstreamsActive: 150,
    averageDocumentSize: '2.5MB'
  },
  
  collaboration: {
    sharedDocuments: 300,
    activeCollaborations: 75,
    commentsPerDocument: 5.2,
    exportDownloads: 180
  },
  
  systemReliability: {
    uptime: '99.9%',
    errorRate: '<0.1%',
    meanTimeToRecovery: '<5 minutes'
  }
}
```

---

## 🚦 **Risk Management & Contingencies**

### **Free Tier Overflow Plan**
```typescript
// Automatic scaling when free tiers are exceeded
const scalingPlan = {
  triggers: {
    neonStorage: {
      at: '90%',
      action: 'Upgrade to Launch plan ($19/month)',
      provides: '10GB storage + 300 compute hours'
    },
    
    r2Storage: {
      at: '80%',
      action: 'Enable paid usage ($0.015/GB)',
      provides: 'Unlimited storage'
    },
    
    vercelCompute: {
      at: '85%', 
      action: 'Upgrade to Pro plan ($20/month)',
      provides: '100 compute hours + team features'
    }
  },
  
  totalMonthlyCost: {
    phase1: '$0', // Pure free tier
    phase2: '$19', // Neon upgrade only
    phase3: '$39', // Neon + Vercel
    phase4: '$44' // All services upgraded
  }
}
```

### **Performance Degradation Response**
```typescript
const performanceIssueResponse = {
  slowQueries: {
    detection: 'Query time >200ms',
    response: [
      'Add database indexes',
      'Implement query result caching',
      'Optimize N+1 query patterns'
    ]
  },
  
  highMemoryUsage: {
    detection: 'Memory usage >80%',
    response: [
      'Implement result pagination', 
      'Add Apollo Client cache cleanup',
      'Optimize bundle size'
    ]
  },
  
  slowPageLoads: {
    detection: 'Page load >3s',
    response: [
      'Enable Cloudflare caching',
      'Implement code splitting',
      'Optimize images and assets'
    ]
  }
}
```

---

## 🎯 **MVP Success Validation**

### **Technical Readiness Checklist**
- [ ] **Authentication**: Multi-provider auth working (email/Google/GitHub)
- [ ] **Database**: Production PostgreSQL with proper schema and indexes
- [ ] **API**: GraphQL endpoint with full CRUD operations
- [ ] **File Storage**: Document uploads/exports working via R2
- [ ] **Security**: Input validation, authorization, audit logging
- [ ] **Performance**: <2s page loads, <200ms API responses
- [ ] **Monitoring**: Error tracking and performance monitoring active
- [ ] **Deployment**: Production deployment automated and tested

### **Business Readiness Checklist**
- [ ] **User Management**: Registration, login, profile management
- [ ] **Core Features**: Document creation, editing, collaboration
- [ ] **Export**: PDF/Markdown export functionality working
- [ ] **Sharing**: Document sharing and permissions working
- [ ] **Mobile**: Responsive design works on mobile devices
- [ ] **Onboarding**: New user onboarding flow complete
- [ ] **Support**: Help documentation and contact methods
- [ ] **Analytics**: User behavior tracking implemented

---

## 💡 **Next Phase Scaling Plan**

When your MVP proves successful and you need to scale beyond free tiers:

### **Phase 2: Growth ($50-100/month)**
- **Neon Launch**: $19/month → 10GB storage, 300 compute hours
- **Vercel Pro**: $20/month → 100 compute hours, team collaboration
- **Cloudflare Workers**: $5/month → Advanced edge computing
- **Redis Cache**: $5/month → Advanced caching layer

### **Phase 3: Scale ($200-500/month)**
- **Dedicated Database**: Move to managed PostgreSQL
- **CDN Premium**: Enhanced Cloudflare features
- **Monitoring Suite**: Advanced APM and alerting
- **Email Service**: Transactional email provider

### **Phase 4: Enterprise ($1000+/month)**
- **Multi-region deployment**
- **Advanced security features**
- **Dedicated support**
- **Custom integrations**

---

**This roadmap provides a complete blueprint for transforming your localStorage-based MVP into a production-ready, scalable platform while staying within free tier limits during validation phase!**