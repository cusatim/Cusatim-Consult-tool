# Workstream Feature

## Overview
Task-oriented workstream management for creating, tracking, and executing business processes with step-by-step workflows.

## Architecture

### Components
- **WorkstreamCreator.tsx** - Main workstream creation and editing interface
  - Dynamic step management
  - Tag-based categorization
  - Progress tracking

### API Layer
- **WorkstreamApi.ts** - Service class for workstream CRUD operations
  - ⚠️ **Migration Status**: localStorage → GraphQL (see MVP_PRODUCTION_ROADMAP.md Phase 1)

### State Management
- Local component state for creation/editing
- No dedicated global store

### Types
- **index.ts** - Workstream entity, step definitions, status enums

## Current Features

### ✅ Implemented
- **Step Management**: Add, edit, reorder, delete steps
- **Tagging System**: Categorize workstreams with colored tags
- **Progress Tracking**: Visual progress indicators
- **Status Management**: Draft → Active → Completed workflow

### 🚧 In Migration (Phase 1-2)
- **API Layer**: localStorage → Prisma → GraphQL
- **Collaboration**: Multi-user workstream execution
- **Notifications**: Step completion alerts

## GraphQL Schema Design (Phase 2)

```graphql
type Workstream {
  id: ID!
  title: String!
  description: String
  status: WorkstreamStatus!
  
  # Steps and Progress
  steps: [WorkstreamStep!]!
  progress: Int! # 0-100 calculated from completed steps
  
  # Organization
  owner: User!
  organization: Organization!
  assignees: [User!]!
  
  # Metadata
  tags: [String!]!
  createdAt: DateTime!
  updatedAt: DateTime!
  dueDate: DateTime
}

type WorkstreamStep {
  id: ID!
  workstream: Workstream!
  title: String!
  description: String
  order: Int!
  completed: Boolean!
  assignee: User
  completedAt: DateTime
  createdAt: DateTime!
}

enum WorkstreamStatus {
  DRAFT
  ACTIVE
  ON_HOLD
  COMPLETED
  CANCELLED
}
```

## Testing Notes

### Current Test Issues
- **Button selector ambiguity**: Icon-only buttons need aria-labels
- **Component mounting**: Proper test setup needed for dynamic step management
- **API mocking**: localStorage tests need GraphQL mock replacement

### Test Coverage Priorities
1. **Step Management**: Add, edit, delete, reorder operations
2. **Tag System**: Creation, assignment, filtering
3. **Progress Calculation**: Automatic progress updates
4. **Status Transitions**: Valid status changes only

## Migration Checklist

### Phase 1: Database (Days 1-7)
- [ ] Design Prisma schema for workstream entities
- [ ] Implement step relationship management
- [ ] Add user assignment functionality

### Phase 2: GraphQL (Days 8-14)
- [ ] Create workstream and step resolvers
- [ ] Implement step reordering mutations
- [ ] Add progress calculation logic

### Phase 3: Collaboration (Days 15-21)
- [ ] Multi-user step assignment
- [ ] Real-time progress updates
- [ ] Notification system for step completion

## Component Testing Strategy

### Current Issues to Fix
```typescript
// Problem: Ambiguous button selectors
screen.getByRole('button', { name: '' }) // Finds multiple icon buttons

// Solution: Add aria-labels
<Button aria-label="Add tag" onClick={addTag}>
  <Tag className="h-4 w-4" />
</Button>
```

## File Structure
```
features/workstream/
├── README.md                    # This file
├── components/                  # UI components
│   └── WorkstreamCreator.tsx   # Main creation/editing interface
├── api/                        # Service layer
│   └── WorkstreamApi.ts       # CRUD operations
├── types/                      # TypeScript definitions
│   └── index.ts               # Workstream and step types
└── __tests__/                  # Test suite
    ├── api/                   # API layer tests
    └── components/            # Component tests (need button fixes)
```