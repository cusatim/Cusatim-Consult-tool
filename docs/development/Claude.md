# Playbook Builder Project Context

## Project Overview
First thing is to reference these two files:

1. the Project Overview.md  /Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/Project Overview.md 
2. the project rules references .md file /Users/ronjohnson/Desktop/Playbook Builder/Consulting-Doc-Tool/PROJECT_RULES_REFERENCE.md

One-Line Definition:
A web application that transforms complex business documentation creation from a 40-hour painful process into a 30-minute guided conversation.
Core Product:
Users answer adaptive questions → System generates comprehensive playbooks, SOPs, policies, and strategic documents → Teams can collaborate, iterate, and track implementation.

## Current Phase:
**Phase 0 MVP**: ✅ PRODUCTION READY (88.9% user success rate)
**Status**: Complete onboarding and personalization system deployed

## Core Features
### Phase 0 (Completed)
1. **User Onboarding**: Profile collection and personalization system
2. **Dashboard Personalization**: Industry/role-specific recommendations
3. **Template Selection**: Filtered template discovery and browsing
4. **Server-side Protection**: Comprehensive authentication and routing

### Future Phases  
1. **Questionnaire Engine**: Adaptive branching questions
2. **Document Generation**: Real-time playbook creation
3. **Document Hub**: Manage multiple playbooks
4. **Export System**: Multiple format outputs

## Technical Stack
- **Frontend**: Next.js 14, TypeScript, TailwindCSS, React
- **Backend**: Next.js API routes, Prisma ORM
- **Database**: PostgreSQL (Neon), Vector embeddings
- **AI**: Vendor Agnostic but preferred Claude API for content enhancement
- **Auth**: Supabase Auth
- **Storage**: Blob

## Key Architectural Decisions
1. Feature-driven development structure
2. API service layer pattern (no inline fetches)
3. Server components where possible
4. Incremental static regeneration
5. Type-safe from DB to UI

### Phase 0 MVP Patterns (Production Ready)
6. **Server-side First Authentication**: All protected routes use `getServerSession(authOptions)` 
7. **Middleware-driven Routing**: Smart routing based on onboarding state at edge level
8. **JWT-Enhanced Tokens**: Include onboarding flags for routing decisions
9. **Profile-driven Personalization**: Industry × Role matrix for dashboard customization
10. **Transaction-based Profile Updates**: Atomic user profile and onboarding completion

## Current Working Directory Structure
/features/[feature-name]/
├── components/     # UI components
├── hooks/          # Feature hooks
├── api/           # API service classes
├── types/         # TypeScript types
└── tests/     # Tests


## Important Context
- Target users: Non-technical business professionals
- Key differentiator: Simplicity over features
- Design principle: Progressive disclosure
- Performance target: <2s page load, <100ms interactions

# Code Conventions

## TypeScript Rules
- Strict mode always enabled
- No `any` types - use `unknown` if necessary
- Interfaces over types for objects
- Explicit return types for functions

## React Patterns
```typescript
// Component structure
interface ComponentProps {
  // Always define props interface
}

export const Component: FC<ComponentProps> = ({ prop }) => {
  // Hooks at top
  // Logic in middle
  // Return JSX at bottom
}

API Pattern

// Always use service classes
export class EntityApi {
  static async getAll(): Promise<Entity[]>
  static async getById(id: string): Promise<Entity>
  static async create(data: CreateEntityDto): Promise<Entity>
  static async update(id: string, data: UpdateEntityDto): Promise<Entity>
  static async delete(id: string): Promise<void>
}

# Context7 MCP Integration

## Overview
Context7 MCP server is integrated to provide up-to-date documentation for our tech stack during development.

## Usage
Add "use context7" to any prompt where you need current documentation:

### Examples for Our Tech Stack
- "Create a Prisma schema with proper indexes. use context7"
- "Set up Next.js 14 App Router API route with TypeScript. use context7"
- "Implement React component with TypeScript strict mode. use context7"
- "Configure PostgreSQL connection with Prisma. use context7"

## Benefits
- Eliminates AI hallucinations about outdated APIs
- Provides version-specific documentation for Next.js 14, Prisma, TypeScript
- Reduces debugging time from deprecated patterns
- Ensures current best practices are followed

## MCP Server Details
- **Transport**: HTTP (https://mcp.context7.com/mcp)
- **Status**: ✅ Connected
- **Scope**: Project-wide via Claude Code CLI
- **Configuration**: Auto-managed by Claude Code

## Team Guidelines
1. Use "use context7" when working with:
   - Next.js 14 App Router patterns
   - Prisma ORM operations
   - TypeScript strict mode features
   - Modern React patterns
2. Especially helpful for API route creation and database schema design
3. Essential when implementing authentication with Supabase + Prisma

# Gemini CLI Integration

## Overview
Gemini CLI is integrated for large-scale codebase analysis and multi-file processing tasks that exceed Claude's optimal context window.

## Usage
Add "use gemini" to any prompt where you need large file or codebase analysis:

### Trigger Command
When user requests analysis with "use gemini", execute:
```bash
gemini --prompt "Analyze the following files: {list_of_files}. {user_question}"
```

### Examples for Large Analysis Tasks
- "Analyze the entire codebase for security vulnerabilities. use gemini"
- "Review all components for performance issues. use gemini" 
- "Find all instances of deprecated patterns across the project. use gemini"
- "Generate comprehensive documentation from all source files. use gemini"

## Benefits
- Handles large codebases without context limits
- Processes multiple files simultaneously
- Provides comprehensive cross-file analysis
- Maintains performance for complex queries

## When to Use Gemini
1. Analysis of 10+ files simultaneously
2. Full codebase reviews
3. Cross-file pattern detection
4. Large-scale refactoring planning
5. Comprehensive security audits

## Command Variables
- `{list_of_files}`: Replace with space-separated file paths or glob patterns
- `{user_question}`: Replace with the specific analysis request

## Integration Guidelines
1. Use "use gemini" when the task involves:
   - Analyzing entire feature directories
   - Cross-referencing multiple components
   - Large-scale code quality reviews
   - Comprehensive security assessments
2. Delegate to Gemini for tasks requiring broad context understanding
3. Combine Gemini analysis results with Claude's implementation capabilities

# AI Agent Navigation & Optimization

## Quick Navigation Map

### 🔐 Authentication System
- **Core Auth Logic**: `/lib/auth.ts` - NextAuth config, JWT strategy, audit logging
- **API Endpoints**: `/app/api/auth/*` - Sign-in, register, password reset
- **UI Components**: `/components/auth/*` - Forms and authentication flows
- **Middleware**: `/middleware.ts` - Rate limiting and security headers
- **Database Schema**: `/prisma/schema.prisma` - User, AuditLog, VerificationToken
- **Rate Limiting**: `/lib/rate-limiter.ts` - Application-level rate limiting
- **Validation**: `/lib/validation-middleware.ts` - Request validation

### 📋 Document Management
- **Feature Directory**: `/features/document-management/` - ✅ Active feature
- **API Services**: `/features/document-management/api/` - Document CRUD operations
- **Components**: `/features/document-management/components/` - UI components

### 🎯 Playbook Creation
- **Feature Directory**: `/features/playbook-creation/` - ✅ Active feature  
- **Playbook Generator**: `/lib/playbook-generator.ts` - Core generation logic
- **AI Services**: `/lib/ai/services/` - AI orchestration and question routing
- **Question Data**: `/lib/questions-data.ts` - Question definitions

### 📤 Export System
- **Feature Directory**: `/features/export/` - Document export functionality
- **Storage**: `/lib/cloudflare-r2.ts` - Cloud storage integration

### 👤 Profile Management
- **Feature Directory**: `/features/profile-management/` - User profile features

### 📊 Workstream Management  
- **Feature Directory**: `/features/workstream/` - Project workflow features

### 🏗️ Core Infrastructure
- **Database**: `/prisma/schema.prisma`, `/lib/prisma.ts`
- **Types**: `/types/next-auth.d.ts` - NextAuth type extensions
- **Utilities**: `/lib/utils.ts`, `/lib/validation.ts`
- **Configuration**: `/next.config.mjs`, `/postcss.config.js`
- **GraphQL**: `/lib/apollo-client.ts` - Apollo client setup
- **Monitoring**: `/lib/monitoring.ts` - Application monitoring
- **Permissions**: `/lib/permissions.ts` - Authorization logic

### 🤖 AI System
- **AI Orchestrator**: `/lib/ai/services/ai-orchestrator.service.ts`
- **Claude Integration**: `/lib/ai/services/claude.service.ts` 
- **Question Routing**: `/lib/ai/services/question-routing.service.ts`
- **Prompt Templates**: `/lib/ai/templates/system-prompts.ts`
- **Context Management**: `/lib/ai/context/session-context.service.ts`

## Agent Task Routing

### 🎨 Frontend Specialist → Use for:
- **UI Components**: Any `.tsx` files in `/components/`, `/app/`, `/features/*/components/`
- **Styling**: TailwindCSS classes, responsive design, component styling
- **User Interactions**: Form handling, state management, user flows
- **React Patterns**: Hooks, context, component architecture

**Skip**: API routes, database schemas, server-side logic

### 🔧 Backend Architect → Use for:
- **API Routes**: Files in `/app/api/*`, service classes in `/features/*/api/`
- **Database**: Prisma schema, migrations, queries
- **Authentication**: NextAuth configuration, JWT handling
- **Server Logic**: Middleware, rate limiting, validation

**Skip**: UI components, styling, client-side state

### 🐛 Ultrathink Debugger → Use for:
- **Error Analysis**: Runtime errors, build failures, type errors
- **Test Issues**: Failed tests, testing strategies
- **Performance Problems**: Slow queries, memory leaks, bundle issues
- **Security Issues**: Authentication failures, validation bypasses

**Focus**: Error logs, stack traces, failing tests

### 🤖 AI Systems Architect → Use for:
- **System Design**: Architecture decisions, design patterns
- **Integration**: External APIs, AI services, third-party tools
- **Scalability**: Performance optimization, caching strategies
- **Documentation**: System documentation, architecture diagrams

**Focus**: High-level system design and integration challenges

## Token Budget Management

### Priority Levels for Context Inclusion

#### 🔴 CRITICAL (Always Include - 30% Budget)
- **Current file being edited**
- **Direct imports/exports** of current file
- **Type definitions** used in current file
- **API route** being called by current component

#### 🟡 HIGH (Include When Relevant - 40% Budget)
- **Related components** in same feature
- **Database schema** for data operations
- **Auth context** for protected routes
- **Validation schemas** for forms

#### 🟢 MEDIUM (Include Selectively - 20% Budget)
- **Test files** for context
- **Similar patterns** in other features
- **Configuration files** when debugging
- **Utility functions** when refactoring

#### ⚪ LOW (Skip Unless Requested - 10% Budget)
- **Generated files** (`prisma/client`, build outputs)
- **Large static data** files
- **Complete test suites**
- **Node modules** or package files

### Token Optimization Markers

Use these comments to help AI agents skip expensive sections:

```typescript
// #region Large Data Structure - Skip for Token Optimization
// [AI-SKIP: 200+ lines of static data, use import instead]
const LARGE_CONFIG = { ... }
// #endregion

// [AI-CONTEXT: Core business logic - Always include]
export const calculatePlaybookScore = () => { ... }
```

## Common Development Workflows

### 🔄 Adding New Feature
1. **Create feature directory**: `/features/[feature-name]/`
2. **Set up structure**: `components/`, `api/`, `types/`, `hooks/`
3. **Add manifest**: Create `manifest.json` with dependencies
4. **Document**: Add JSDoc headers and `.ai-summary.md`
5. **Test**: Add test files and update CI

**Files to Update**: 
- `/features/[feature]/manifest.json`
- `/features/[feature]/.ai-summary.md` 
- `/types/index.ts` (if adding shared types)

### 🔐 Modifying Authentication
1. **Schema changes**: Update `/prisma/schema.prisma`
2. **API updates**: Modify `/app/api/auth/*` routes
3. **Auth logic**: Update `/lib/auth.ts` functions
4. **UI updates**: Modify `/components/auth/*` forms
5. **Middleware**: Update rate limits in `/middleware.ts`

**Critical Files**:
- `/lib/auth.ts:8-164` (authOptions configuration)
- `/middleware.ts:55-148` (rate limiting logic)
- `/prisma/schema.prisma` (User model)

### 📊 Database Schema Changes
1. **Update schema**: Edit `/prisma/schema.prisma`
2. **Generate migration**: `npx prisma migrate dev`
3. **Update types**: Regenerate Prisma client
4. **Update API**: Modify service classes
5. **Test changes**: Update tests and validate

**Always run after schema changes**:
```bash
npx prisma generate
npx prisma db push  # or migrate dev
```

### 🎨 UI Component Development  
1. **Create component**: In appropriate `/components/` directory
2. **Add types**: Interface for props
3. **Add JSDoc**: Document purpose and usage
4. **Import/export**: Update index files
5. **Test**: Add Storybook or test coverage

**Component Template**:
```typescript
/**
 * @component ComponentName  
 * @purpose Brief description of what this component does
 * @context Where/when this component is used
 * @dependencies List of key dependencies or hooks used
 * @performance Any performance considerations
 */
```

## Performance Targets & Monitoring

### 🎯 Key Metrics
- **Page Load**: <2s initial load
- **Interactions**: <100ms response time
- **API Calls**: <500ms response time
- **Database Queries**: <100ms execution time

### 📊 Monitoring Points
- **Core Web Vitals**: FCP, LCP, CLS, FID
- **API Response Times**: Track in middleware
- **Database Performance**: Monitor slow queries
- **Authentication Flow**: Track sign-in success rates

### 🔧 Optimization Guidelines
- **Images**: Use Next.js Image component with optimization
- **Code Splitting**: Lazy load heavy components
- **Caching**: Implement at API and database level
- **Bundle Size**: Monitor and optimize regularly

## Security Considerations

### 🔒 Authentication Security
- **JWT Strategy**: No database sessions, stateless tokens
- **Rate Limiting**: Multiple layers (edge + application)
- **Audit Logging**: All auth actions logged with IP/UserAgent
- **Input Validation**: Zod schemas for all inputs

### 🛡️ General Security Practices
- **Environment Variables**: Never commit secrets
- **SQL Injection**: Use Prisma parameterized queries
- **XSS Protection**: Sanitize user inputs
- **CSRF**: NextAuth provides built-in protection

### 📝 Security Headers (Middleware)
```typescript
// Set in middleware.ts
'X-Content-Type-Options': 'nosniff'
'X-Frame-Options': 'DENY' 
'X-XSS-Protection': '1; mode=block'
'Strict-Transport-Security': 'max-age=31536000'
```

# important-instruction-reminders
Do what has been asked; nothing more, nothing less.
NEVER create files unless they're absolutely necessary for achieving your goal.
ALWAYS prefer editing an existing file to creating a new one.
NEVER proactively create documentation files (*.md) or README files. Only create documentation files if explicitly requested by the User.