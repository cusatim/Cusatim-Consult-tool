# Features Directory

This directory contains all feature modules organized following the feature-driven development pattern specified in CLAUDE.md.

## Feature Structure

Each feature follows this standardized structure:
```
features/[feature-name]/
├── README.md          # Feature documentation and migration status
├── components/        # UI components
├── hooks/            # Feature-specific hooks
├── api/              # API service classes
├── services/         # Business logic
├── types/            # TypeScript definitions
└── __tests__/        # Test suite
    ├── api/          # API layer tests
    └── components/   # Component tests
```

## Current Features

### 👤 [Onboarding](./onboarding/)
**Status**: ✅ Production Ready (Phase 0 MVP)  
**Description**: User profile collection and personalization system for new user experience

**Key Components**: SimpleOnboarding, OnboardingService, useOnboarding hook  
**Integration**: Dashboard personalization, template filtering, server-side protection

### 🎯 [Playbook Creation](./playbook-creation/)
**Status**: ⚠️ API Migration In Progress  
**Description**: Adaptive questionnaire system for generating business playbooks

**Key Components**: PlaybookCreator, QuestionForm, PlaybookPreview, CompletedPlaybook  
**Migration Status**: localStorage → GraphQL stubs (Phase 1)

### 📁 [Document Management](./document-management/)
**Status**: ⚠️ API Migration Pending  
**Description**: Centralized document hub with collaboration features

**Key Components**: DocumentDashboard, DocumentCard, DocumentViewer  
**Migration Status**: localStorage/mock data → GraphQL (Phase 1-2)

### ⚡ [Workstream](./workstream/)
**Status**: ⚠️ API Migration Pending  
**Description**: Task-oriented workflow management with step tracking

**Key Components**: WorkstreamCreator  
**Migration Status**: localStorage → GraphQL (Phase 1-2)

## Migration Roadmap Status

### Phase 0: MVP Foundation (COMPLETED) ✅
**Status**: Production Ready - 88.9% user success rate achieved
- **Onboarding**: ✅ Complete user profile system with personalization  
- **Authentication**: ✅ Server-side protection and JWT token management
- **Templates**: ✅ Template selection and filtering system
- **Dashboard**: ✅ Personalized recommendations based on user profile
- **Route Protection**: ✅ Middleware-based authentication and routing

### Phase 1: Database Foundation (Days 1-7) 🚧
- **Playbook Creation**: ✅ API stubs ready for Prisma
- **Document Management**: 🔄 localStorage cleanup needed  
- **Workstream**: 🔄 localStorage cleanup needed

### Phase 2: GraphQL API (Days 8-14) 📋
- Schema design templates available in each feature README
- Apollo Client integration planned
- Real-time collaboration features

### Phase 3: Production Deployment (Days 15-21) 🚀
- Vercel deployment
- Neon PostgreSQL
- Cloudflare R2 file storage

## Development Guidelines

### Component Patterns
- **Target**: `FC<ComponentProps>` pattern (CLAUDE.md compliance)
- **Current**: Mixed export patterns being standardized
- **Testing**: Component tests isolated from API layer

### API Layer
- **Pattern**: Service classes with static methods
- **Current**: GraphQL-ready stubs replacing localStorage
- **Testing**: Will use GraphQL mocks in Phase 2

### State Management
- **Playbook Creation**: Zustand store with persistence
- **Document Management**: React state and context
- **Workstream**: Local component state

## Testing Strategy

### Current Status
- Jest configuration fixed and working
- Component tests pass
- API tests need GraphQL mocks (Phase 2)

### Test Coverage Goals
- **Unit Tests**: Components isolated from API
- **Integration Tests**: GraphQL operations
- **E2E Tests**: Complete user flows

## Next Steps

1. **Complete localStorage cleanup** in remaining features
2. **Implement Prisma schema** based on existing API structures
3. **Convert to FC<ComponentProps>** pattern for consistency
4. **Add GraphQL operations** in Phase 2

See individual feature READMEs for detailed migration checklists and technical specifications.