# Document Management Feature

## Overview
Centralized document management system for all organizational playbooks, workstreams, and strategic documents with collaboration features.

## Architecture

### Components
- **DocumentDashboard.tsx** - Main dashboard with document grid and filters
- **DocumentCard.tsx** - Individual document preview cards
- **DocumentListItem.tsx** - List view items for documents
- **DocumentSidebar.tsx** - Navigation and filtering sidebar
- **DocumentViewer.tsx** - Full document reading interface

### API Layer
- **DocumentApi.ts** - Service class for document CRUD operations
  - ⚠️ **Migration Status**: localStorage → GraphQL (see MVP_PRODUCTION_ROADMAP.md Phase 1)

### State Management
- Documents managed through React state and context
- No dedicated store (unlike playbook creation)

### Types
- **index.ts** - Document entity types, collaboration types, filter types

## Current Status

### ✅ Working
- Document listing and filtering
- Collaboration metadata display
- Document status tracking
- Basic CRUD operations via DocumentApi

### 🚧 In Migration (Phase 1-2)
- **API Layer**: Mixed localStorage/mock data → GraphQL
- **File Storage**: Local → Cloudflare R2 (Phase 3)
- **Real-time Collaboration**: To be implemented with GraphQL subscriptions

## GraphQL Schema Design (Phase 2)

```graphql
type Document {
  id: ID!
  title: String!
  description: String
  type: DocumentType! # playbook, workstream, policy, strategy
  status: DocumentStatus! # draft, review, active, archived
  content: JSON
  tags: [String!]!
  
  # Ownership & Organization
  owner: User!
  organization: Organization!
  
  # Collaboration
  collaborators: [Collaboration!]!
  
  # Metadata
  progress: Int! # 0-100
  createdAt: DateTime!
  updatedAt: DateTime!
  lastModified: DateTime!
}

type Collaboration {
  id: ID!
  user: User!
  document: Document!
  role: CollaborationRole! # owner, editor, viewer
  createdAt: DateTime!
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
  ARCHIVED
}
```

## Migration Priority

### High Priority (Phase 1)
- Replace localStorage with Prisma queries
- Implement proper user ownership and permissions
- Add organization-level document access

### Medium Priority (Phase 2)
- GraphQL API with filtering and sorting
- Real-time collaboration updates
- Document versioning system

### Low Priority (Phase 3)
- File attachments via Cloudflare R2
- Advanced search and indexing
- Document templates system

## File Structure
```
features/document-management/
├── README.md                   # This file
├── components/                 # UI components
│   ├── DocumentDashboard.tsx  # Main dashboard
│   ├── DocumentCard.tsx       # Document preview cards
│   ├── DocumentListItem.tsx   # List view items
│   ├── DocumentSidebar.tsx    # Filters and navigation
│   └── DocumentViewer.tsx     # Document reading interface
├── api/                       # Service layer
│   └── DocumentApi.ts        # CRUD operations
├── types/                     # TypeScript definitions
│   └── index.ts              # Document and collaboration types
└── __tests__/                 # Test suite
    └── api/                  # API layer tests
```