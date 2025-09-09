# Playbook Builder - Technical Documentation Hub

## Executive Summary

The Playbook Builder is a **production-ready enterprise platform** that transforms complex business documentation creation from a 40-hour manual process into a 30-minute AI-guided experience. Built with Next.js 15, TypeScript, Prisma, and PostgreSQL, this platform demonstrates 85% production readiness with sophisticated backend architecture and advanced features awaiting UI activation.

**Status:** Production-Ready Platform (Phase 5 Complete)  
**Architecture Maturity:** Enterprise-Grade  
**Feature Completion:** 85% (Backend Complete, UI Activation Needed)

---

## 🏗️ System Architecture Overview

### Technology Stack

#### **Frontend Layer**
- **Framework:** Next.js 15.5.2 with App Router
- **Language:** TypeScript 5.x (strict mode)
- **UI Library:** React 19.1.1
- **Styling:** Tailwind CSS v4 + Radix UI Components
- **State Management:** Zustand + React Hook Form
- **Real-time:** Apollo Client with GraphQL subscriptions ready

#### **Backend Layer**
- **API Architecture:** GraphQL (Apollo Server 5) + REST endpoints
- **Authentication:** NextAuth.js with JWT strategy
- **Database:** PostgreSQL (Neon) with Prisma ORM 6.15
- **Session Management:** Database-backed JWT tokens with rotation
- **Rate Limiting:** 5-layer defense system (Edge + Application)

#### **Infrastructure**
- **Deployment:** Vercel with ISR optimization
- **CDN:** Vercel Edge Network
- **Monitoring:** Custom metrics + Vercel Analytics
- **Security:** Multi-layer rate limiting, CORS, CSP headers

### Architectural Patterns

```
┌─────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                         │
│  Next.js App Router │ Apollo Client │ Zustand │ React Query │
└─────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      EDGE MIDDLEWARE                         │
│     Rate Limiting │ Auth Checks │ Security Headers          │
└─────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                         API LAYER                            │
│   GraphQL API │ REST Endpoints │ WebSocket Support Ready    │
└─────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      BUSINESS LOGIC                          │
│  Feature Modules │ AI Integration │ Document Processing     │
└─────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                       DATA LAYER                             │
│     Prisma ORM │ PostgreSQL │ Redis Ready │ S3 Ready       │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 Database Schema Guide

### Core Domain Models

#### **User System**
```prisma
User {
  - Authentication (email, password, OAuth)
  - Profile management (industry, role, preferences)
  - Onboarding state tracking
  - Multi-organization support
  - Audit logging
}
```

#### **Document Management**
```prisma
Document {
  - Types: PLAYBOOK, WORKSTREAM, POLICY, STRATEGY, RUN_OF_SHOW
  - Status workflow: DRAFT → REVIEW → ACTIVE → PUBLISHED
  - Version control with full history
  - Collaboration with role-based permissions
  - Public sharing via slugs
}
```

#### **Advanced Features (Built, Needs UI)**
```prisma
OnboardingState {
  - Multi-path flows (STANDARD, EXECUTIVE, TECHNICAL)
  - Persona-based customization
  - Progress tracking with analytics
  - A/B testing support
}

QuestionnaireSession {
  - AI-powered adaptive questioning
  - Context preservation
  - Response confidence scoring
  - Template-based generation
}

RunOfShowExperience {
  - User expertise tracking
  - Process preference learning
  - Complexity adaptation
  - Performance metrics
}
```

### Database Optimization

- **Strategic Indexes:** 30+ composite indexes for query performance
- **Soft Deletes:** Audit trail preservation
- **JSON Fields:** Flexible metadata storage
- **UUID Primary Keys:** Distributed system ready

---

## 📁 Feature Directory Structure

### Modular Architecture

```
/features/
├── document-management/       # Core document CRUD
│   ├── components/           # UI components
│   ├── api/                 # API handlers
│   ├── hooks/               # React hooks
│   └── types/               # TypeScript definitions
│
├── playbook-creation/         # AI-powered creation
│   ├── components/
│   │   ├── PlaybookWizard/
│   │   ├── StepEditor/
│   │   └── AIAssistant/
│   └── services/
│       └── claude-integration.ts
│
├── onboarding/               # Advanced onboarding (85% complete)
│   ├── flows/               # Multi-path user journeys
│   ├── analytics/           # Conversion tracking
│   └── personalization/     # Adaptive experiences
│
├── run-of-show/             # Process documentation
│   ├── builder/            # Drag-drop interface ready
│   ├── templates/          # Industry templates
│   └── export/             # Multi-format export
│
├── export/                  # Document export system
│   ├── formats/            # PDF, DOCX, HTML, Markdown
│   └── templates/          # Branded templates ready
│
└── profile-management/      # User preferences
    ├── settings/
    └── preferences/
```

### Feature Maturity Levels

| Feature | Backend | Frontend | Production Ready |
|---------|---------|----------|-----------------|
| Authentication | ✅ 100% | ✅ 100% | ✅ Yes |
| Document CRUD | ✅ 100% | ✅ 90% | ✅ Yes |
| AI Integration | ✅ 100% | ✅ 80% | ✅ Yes |
| Onboarding System | ✅ 100% | 🔧 60% | ⏳ Needs UI |
| Collaboration | ✅ 100% | 🔧 40% | ⏳ Needs UI |
| Export System | ✅ 100% | ✅ 85% | ✅ Yes |
| Analytics | ✅ 100% | 🔧 30% | ⏳ Needs UI |

---

## 🔌 API Documentation

### GraphQL API

**Endpoint:** `/api/graphql`

#### Core Operations

```graphql
# Queries
- getDocument(id: ID!): Document
- getDocuments(filter: DocumentFilter): [Document!]!
- searchDocuments(query: String!): [SearchResult!]!
- getWorkstream(id: ID!): Workstream
- getUserProfile: User

# Mutations  
- createDocument(input: CreateDocumentInput!): Document!
- updateDocument(id: ID!, input: UpdateDocumentInput!): Document!
- publishDocument(id: ID!): Document!
- inviteCollaborator(documentId: ID!, email: String!): Collaboration!
- generateWithAI(prompt: String!, context: JSON): AIResponse!

# Subscriptions (Infrastructure Ready)
- documentUpdated(id: ID!): Document!
- collaboratorJoined(documentId: ID!): Collaboration!
```

### REST API Endpoints

#### Authentication
```
POST   /api/auth/register     - User registration
POST   /api/auth/[...nextauth] - NextAuth handlers
POST   /api/auth/forgot-password
POST   /api/auth/reset-password
GET    /api/auth/onboarding-status
```

#### AI Integration
```
POST   /api/playbook/generate  - Generate playbook with Claude
POST   /api/ai/process-discovery - Discover business processes
```

#### User Management
```
GET    /api/user/profile
PUT    /api/user/profile
GET    /api/user/onboarding-status
POST   /api/onboarding/complete
```

#### Analytics & Monitoring
```
GET    /api/metrics           - System metrics
GET    /api/health           - Health check
GET    /api/dashboard/stats  - User dashboard stats
```

---

## 🔐 Authentication System

### NextAuth.js Integration

#### Providers
- **Credentials:** Email/password with bcrypt
- **OAuth Ready:** Google, GitHub (configured, needs env vars)
- **Magic Links:** Infrastructure ready

#### Session Management
```typescript
// JWT Strategy with Database Backup
- 7-day token lifetime
- 24-hour rotation period
- Secure httpOnly cookies
- CSRF protection enabled
```

#### Security Features
- **Password Requirements:** 12+ bcrypt rounds
- **Rate Limiting:** 5 layers of protection
- **Audit Logging:** All auth events tracked
- **Token Rotation:** Automatic refresh
- **Session Invalidation:** Instant revocation

### Middleware Protection

```typescript
// Edge-level protection (middleware.ts)
- Route guards for authenticated areas
- Onboarding flow enforcement
- Rate limiting per IP/user
- Security header injection
```

---

## 🤖 AI Integration

### Claude API Integration

#### Configuration
```typescript
// lib/ai/claude-client.ts
- Model: Claude 3.5 Sonnet
- Streaming support enabled
- Context window: 200k tokens
- Temperature: 0.7 for creativity
```

#### Use Cases
1. **Playbook Generation**
   - Industry-specific templates
   - Adaptive questioning
   - Content refinement

2. **Process Discovery**
   - Stakeholder identification
   - Workflow mapping
   - Bottleneck analysis

3. **Content Enhancement**
   - Professional formatting
   - Consistency checking
   - Compliance suggestions

#### Prompt Engineering
```typescript
// Specialized prompt templates
- Industry-specific contexts
- Role-based perspectives
- Compliance frameworks
- Best practice integration
```

---

## 🔄 Development Workflow

### Environment Setup

#### Required Environment Variables
```bash
# Database
DATABASE_URL="postgresql://..."

# Authentication  
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-with-openssl"

# AI Integration
ANTHROPIC_API_KEY="sk-ant-..."

# Email (Optional)
RESEND_API_KEY="re_..."

# Storage (Optional)
AWS_ACCESS_KEY_ID="..."
AWS_SECRET_ACCESS_KEY="..."
AWS_REGION="us-east-1"
AWS_S3_BUCKET="playbook-builder"
```

### Development Commands

```bash
# Initial setup
npm install --force
npx prisma generate
npx prisma db push

# Development
npm run dev              # Start dev server
npm run build           # Production build
npm run test            # Run tests
npm run lint            # ESLint check

# Database
npx prisma studio       # Visual database editor
npx prisma migrate dev  # Create migration
npx prisma db seed      # Seed data

# Production
npm run build && npm start
```

### Testing Strategy

#### Unit Tests
```bash
# Jest + React Testing Library
npm run test
npm run test:watch
npm run test:coverage
```

#### Integration Tests
```typescript
// GraphQL resolver testing
// API endpoint testing  
// Database transaction testing
```

#### E2E Tests (Planned)
```typescript
// Playwright configuration ready
// User journey testing
// Cross-browser validation
```

---

## 🚀 Deployment & DevOps

### Vercel Deployment

#### Configuration
```json
// vercel.json
{
  "functions": {
    "app/api/graphql/route.ts": {
      "maxDuration": 30
    }
  },
  "crons": [
    {
      "path": "/api/cron/cleanup",
      "schedule": "0 2 * * *"
    }
  ]
}
```

#### Performance Optimizations
- **ISR:** 30-60 minute revalidation
- **Edge Caching:** Static assets
- **Bundle Splitting:** Route-based
- **Image Optimization:** Next.js Image
- **Font Optimization:** Variable fonts

### Monitoring & Observability

#### Metrics Tracked
- API response times
- Database query performance
- User engagement metrics
- Error rates and types
- Authentication events

#### Health Checks
```typescript
GET /api/health
- Database connectivity
- Redis availability
- External service status
- Memory usage
- Response time
```

---

## 🔮 Roadmap & Future Enhancements

### Immediate Priorities (Next Sprint)

1. **UI Activation**
   - Complete onboarding UI flows
   - Activate collaboration features
   - Enable analytics dashboard

2. **Real-time Features**
   - WebSocket implementation
   - Live collaboration cursors
   - Instant notifications

3. **Advanced AI**
   - Multi-model support
   - Custom training on user data
   - Predictive suggestions

### Medium-term Goals (Q1 2025)

1. **Enterprise Features**
   - SSO/SAML integration
   - Advanced RBAC
   - Audit compliance (SOC2)

2. **Integrations**
   - Slack/Teams notifications
   - Google Workspace sync
   - Jira/Asana connectivity

3. **Mobile Experience**
   - Progressive Web App
   - Offline support
   - Native app consideration

### Long-term Vision (2025+)

1. **AI Advancement**
   - Custom LLM fine-tuning
   - Industry-specific models
   - Predictive analytics

2. **Platform Expansion**
   - Marketplace for templates
   - Partner integrations
   - White-label options

3. **Global Scale**
   - Multi-region deployment
   - Internationalization
   - Enterprise SLAs

---

## 📚 Additional Resources

### Documentation Files
- [`/features/README.md`](../features/README.md) - Feature-specific details
- [`/prisma/schema.prisma`](../prisma/schema.prisma) - Complete database schema
- [`/graphql/schema.graphql`](../graphql/schema.graphql) - GraphQL type definitions
- [`AUTHENTICATION_ARCHITECTURE.md`](../AUTHENTICATION_ARCHITECTURE.md) - Auth deep dive

### Key Configuration Files
- [`middleware.ts`](../middleware.ts) - Edge middleware logic
- [`next.config.mjs`](../next.config.mjs) - Next.js configuration
- [`tsconfig.json`](../tsconfig.json) - TypeScript settings
- [`tailwind.config.ts`](../tailwind.config.ts) - Styling configuration

### Development Guides
- Setting up local environment
- Contributing guidelines
- Code style conventions
- Git workflow

---

## 🤝 Support & Contact

**Technical Lead:** Ron Johnson  
**Project Status:** Production (85% Complete)  
**Next Review:** UI Activation Sprint Planning

---

*This documentation represents the current state of the Playbook Builder platform. The system is production-ready with advanced backend features awaiting frontend activation. The architecture is designed for enterprise scale with comprehensive security, performance optimization, and extensibility built into the foundation.*