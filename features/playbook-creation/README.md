# Playbook Creation Feature

## Overview
The playbook creation feature handles the complete lifecycle of business playbook generation through an adaptive questionnaire system.

## Architecture

### Components
- **PlaybookCreator.tsx** - Main orchestration component for the creation flow
- **QuestionForm.tsx** - Dynamic form component that renders different question types
- **PlaybookPreview.tsx** - Shows generated playbook content before completion
- **CompletedPlaybook.tsx** - Final state with export and management options

### API Layer
- **PlaybookApi.ts** - Service class for playbook CRUD operations
  - ⚠️ **Currently in migration**: localStorage → GraphQL (see MVP_PRODUCTION_ROADMAP.md Phase 1)
  - All methods stubbed for GraphQL implementation

### Services
- **playbook-generator.ts** - Core business logic for converting answers to playbooks
- **question-engine.ts** - Handles question flow, branching, and validation

### State Management
- **usePlaybookStore.ts** - Zustand store for creation flow state
- Manages: current answers, question progress, generated content

### Types
- **index.ts** - TypeScript definitions for playbooks, questions, answers

## Current Status (Pre-GraphQL Migration)

### ✅ Working
- Question flow and branching logic
- Playbook generation from answers
- Component rendering and navigation
- Export to Markdown

### 🚧 In Migration (Phase 1 - Days 1-7)
- **API Layer**: All CRUD operations stubbed for GraphQL
- **Database Schema**: localStorage data structures → PostgreSQL entities
- **Testing**: Component tests work, API tests will need GraphQL mocks

### 📋 GraphQL Schema Design (Phase 2)
```graphql
type Playbook {
  id: ID!
  title: String!
  content: JSON!
  status: PlaybookStatus!
  ownerId: ID!
  organizationId: ID!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Mutation {
  createPlaybook(input: CreatePlaybookInput!): Playbook!
  updatePlaybook(id: ID!, input: UpdatePlaybookInput!): Playbook!
  deletePlaybook(id: ID!): Boolean!
}
```

## Development Notes

### Component Pattern Migration
- **Target**: Convert to `FC<ComponentProps>` pattern (CLAUDE.md compliance)
- **Current**: Mixed default/named function exports
- **Timeline**: After GraphQL API is stable

### Testing Strategy
- **Unit Tests**: Components isolated from API layer
- **Integration Tests**: Will use GraphQL mocks
- **E2E Tests**: Full creation flow validation

## Migration Checklist

### Phase 1: Database (Days 1-7)
- [ ] Design Prisma schema for playbook entities
- [ ] Create migration scripts for existing data
- [ ] Replace API stubs with Prisma operations

### Phase 2: GraphQL (Days 8-14)
- [ ] Define GraphQL schema
- [ ] Implement resolvers
- [ ] Update components to use Apollo Client
- [ ] Replace Zustand with GraphQL cache

### Phase 3: Production (Days 15-21)
- [ ] Deploy to Vercel
- [ ] Configure Neon PostgreSQL
- [ ] Set up Cloudflare R2 for exports

## File Structure
```
features/playbook-creation/
├── README.md                    # This file
├── components/                  # UI components
│   ├── PlaybookCreator.tsx     # Main creation flow
│   ├── QuestionForm.tsx        # Dynamic question renderer
│   ├── PlaybookPreview.tsx     # Generated content preview
│   └── CompletedPlaybook.tsx   # Final state management
├── api/                        # Service layer
│   └── PlaybookApi.ts         # CRUD operations (GraphQL stubs)
├── services/                   # Business logic
│   ├── playbook-generator.ts  # Answer → Playbook conversion
│   └── question-engine.ts     # Question flow management
├── hooks/                      # State management
│   └── usePlaybookStore.ts    # Creation flow state
├── types/                      # TypeScript definitions
│   └── index.ts               # Feature-specific types
└── __tests__/                  # Test suite
    ├── api/                   # API layer tests
    └── components/            # Component tests
```