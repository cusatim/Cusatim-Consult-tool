# Comprehensive Dependency Mapping Analysis
## Playbook Builder Project - Safe File Reorganization Guide

Generated: September 7, 2025

---

## Executive Summary

This analysis provides a complete dependency map of the Playbook Builder project to enable safe file reorganization without breaking functionality. The project is a Next.js 15 application with TypeScript, Prisma ORM, GraphQL API, and Claude AI integration.

---

## 1. Import Path Mapping

### Core Import Patterns
- **Absolute imports**: `@/` prefix (mapped to project root via TypeScript paths)
- **Relative imports**: `./` and `../` for local module imports
- **Node modules**: Direct package imports from `node_modules`

### Critical Import Dependencies

#### Authentication System
- `/lib/auth.ts` - Core auth configuration (imported by 15+ files)
- `/app/api/auth/[...nextauth]/route.ts` - NextAuth handler
- Dependencies: `next-auth`, `@next-auth/prisma-adapter`, `bcryptjs`

#### Database Layer
- `/lib/prisma.ts` - Prisma client singleton (imported by 20+ files)
- `/prisma/schema.prisma` - Database schema definition
- Dependencies: `@prisma/client`, `prisma`

#### AI Integration
- `/lib/ai/services/claude.service.ts` - Claude API integration
- `/lib/ai/templates/` - Prompt templates
- `/lib/ai/context/` - Session context management
- Dependencies: `@anthropic-ai/sdk`

#### GraphQL API
- `/app/api/graphql/route.ts` - GraphQL endpoint
- `/graphql/resolvers/` - Resolver implementations
- `/lib/apollo-client.ts` - Apollo client configuration
- Dependencies: `@apollo/server`, `@apollo/client`, `graphql`

---

## 2. API Route Dependencies

### API Route Structure
```
/app/api/
├── admin/
│   └── metrics/route.ts
├── auth/
│   ├── [...nextauth]/route.ts     [CRITICAL]
│   ├── forgot-password/route.ts
│   ├── new-password/route.ts
│   ├── onboarding-status/route.ts
│   ├── register/route.ts
│   └── reset-password/route.ts
├── cron/
│   └── cleanup/route.ts
├── dashboard/
│   └── stats/route.ts
├── graphql/route.ts               [CRITICAL]
├── health/route.ts
├── metrics/route.ts
├── onboarding/
│   └── complete/route.ts
├── playbook/
│   └── generate/route.ts         [CRITICAL]
├── profile/
│   ├── delete-account/route.ts
│   └── upload-image/route.ts
├── test/
│   ├── claude/route.ts
│   ├── email/route.ts
│   └── resend-email/route.ts
└── user/
    ├── onboarding-status/route.ts
    └── profile/route.ts
```

### Critical API Dependencies
1. **Authentication Routes** - Depend on:
   - `/lib/auth.ts`
   - `/lib/prisma.ts`
   - Environment variables: `NEXTAUTH_SECRET`, `NEXTAUTH_URL`

2. **GraphQL Route** - Depends on:
   - All `/graphql/resolvers/*`
   - `/lib/prisma.ts`
   - `/lib/apollo-client.ts`

3. **Playbook Generation** - Depends on:
   - `/lib/ai/services/claude.service.ts`
   - `/lib/playbook-generator.ts`
   - Environment variable: `ANTHROPIC_API_KEY`

---

## 3. Configuration File Analysis

### Critical Configuration Files

#### CANNOT BE MOVED/DELETED:
- `package.json` - Node.js project manifest
- `next.config.mjs` - Next.js configuration
- `tsconfig.json` - TypeScript configuration
- `postcss.config.js` - PostCSS configuration
- `tailwind.config.ts` - Tailwind CSS configuration
- `.env.local` - Local environment variables
- `.env.production` - Production environment variables
- `prisma/schema.prisma` - Database schema
- `middleware.ts` - Next.js middleware (rate limiting & auth)
- `vercel.json` - Vercel deployment configuration

#### Build & Development Files:
- `jest.config.js` - Test configuration
- `jest.setup.js` - Test setup
- `components.json` - shadcn/ui components config

### Environment Variables Required
```
# Authentication
NEXTAUTH_SECRET
NEXTAUTH_URL
AUTH_GOOGLE_ID
AUTH_GOOGLE_SECRET
AUTH_GITHUB_ID
AUTH_GITHUB_SECRET

# Database
DATABASE_URL

# AI Services
ANTHROPIC_API_KEY
CLAUDE_MODEL
CLAUDE_MAX_TOKENS
CLAUDE_TEMPERATURE

# Email
RESEND_API_KEY
EMAIL_FROM_ADDRESS
EMAIL_FROM_NAME

# Storage (Cloudflare R2)
CLOUDFLARE_R2_ACCESS_KEY_ID
CLOUDFLARE_R2_SECRET_ACCESS_KEY
CLOUDFLARE_R2_ACCOUNT_ID
CLOUDFLARE_R2_BUCKET_NAME
CLOUDFLARE_R2_PUBLIC_DOMAIN

# GraphQL
GRAPHQL_ENDPOINT
NEXT_PUBLIC_GRAPHQL_ENDPOINT
```

---

## 4. Database and Schema Dependencies

### Prisma Schema Models
- User (core authentication)
- UserProfile (user preferences)
- Organization
- Document
- Workstream
- Session
- Account (OAuth providers)
- AuditLog
- AI-related tables (prompts, sessions, context)

### Database Dependencies:
- PostgreSQL database
- Prisma migrations in `/prisma/migrations/`
- Seed files in `/prisma/seed-templates.ts`

---

## 5. Root Directory File Analysis

### CRITICAL FILES (Cannot be moved/deleted)
```
├── middleware.ts              # Edge middleware for auth & rate limiting
├── package.json              # Project dependencies
├── package-lock.json         # Dependency lock file
├── next.config.mjs           # Next.js configuration
├── tsconfig.json             # TypeScript configuration
├── postcss.config.js         # PostCSS configuration
├── vercel.json              # Vercel deployment config
├── .env.local               # Local environment variables
├── .env.production          # Production environment variables
├── jest.config.js           # Jest test configuration
├── jest.setup.js            # Jest setup file
└── components.json          # shadcn/ui configuration
```

### SAFE TO MOVE (to appropriate directories)
```
Test Files (move to __tests__/ or test/):
├── auth_test_suite.py
├── auth-validation-test.py
├── complete-flow-validation.py
├── e2e-claude-integration-test.js
├── mvp-user-flow-test.py
├── playwright-test.js
├── test-claude-connection.js
├── test-data-integrity.js
├── test-database-schema.js
├── test-milestone-1a.js
├── test-scenario-1.js
├── test-scenarios.js
├── test-security.js
└── validate-claude-integration.js

Scripts (move to scripts/):
└── auth-critical-fixes.sh
```

### SAFE TO DELETE (temporary/generated files)
```
Reports & Logs:
├── CLAUDE_AI_INTEGRATION_TEST_REPORT.md
├── claude-ai-integration-test-report.json
├── FORGOT_PASSWORD_TEST_REPORT.md
├── SCENARIO_1_TEST_REPORT.md
├── mvp-flow-test-report.json
├── test-report.json
├── final-deploy.log
├── vercel-deploy.log
├── cookies.txt
├── pnpm-lock.yaml            # (if using npm, not pnpm)
└── tsconfig.tsbuildinfo      # TypeScript build cache
```

### NEEDS INVESTIGATION
```
Documentation (check if actively used):
├── PRODUCTION_STATUS.md
├── Project_Overview_Updated.md
└── README.md                 # Keep if it's the main project README
```

---

## 6. Build and Deployment Dependencies

### Build Process Requirements
1. **Pre-build**: `prisma generate` (generates Prisma client)
2. **Build**: `next build` (builds Next.js application)
3. **Required files**:
   - All source code in `/app`, `/components`, `/lib`, `/features`
   - Configuration files (next.config.mjs, tsconfig.json, etc.)
   - Public assets in `/public`
   - Environment variables

### Deployment Configuration
- **Platform**: Vercel
- **Configuration**: `vercel.json`
- **Build command**: `prisma generate && next build`
- **Output directory**: `.next/`

---

## Critical Path Report

### Files That MUST NOT Be Moved
1. **Root Configuration Files**
   - `middleware.ts` - Required at root for Next.js
   - `next.config.mjs` - Required at root
   - `package.json` - Required at root
   - `tsconfig.json` - Required at root
   - `.env*` files - Required at root

2. **Directory Structure (Fixed by Next.js)**
   - `/app` - App Router directory
   - `/public` - Static assets
   - `/prisma` - Database schema and migrations
   - `/node_modules` - Dependencies

3. **Critical Libraries**
   - `/lib/auth.ts` - Referenced by multiple files
   - `/lib/prisma.ts` - Database client singleton
   - `/lib/ai/services/claude.service.ts` - AI integration

---

## Safe Cleanup List

### Immediately Safe to Delete
```bash
# Test reports and logs
rm CLAUDE_AI_INTEGRATION_TEST_REPORT.md
rm claude-ai-integration-test-report.json
rm FORGOT_PASSWORD_TEST_REPORT.md
rm SCENARIO_1_TEST_REPORT.md
rm mvp-flow-test-report.json
rm test-report.json
rm final-deploy.log
rm vercel-deploy.log
rm cookies.txt
rm tsconfig.tsbuildinfo
```

### Safe to Reorganize
```bash
# Move test files to test directory
mkdir -p __tests__/e2e
mkdir -p __tests__/integration
mkdir -p scripts

# Move Python test files
mv *.py __tests__/integration/

# Move JavaScript test files
mv test-*.js __tests__/e2e/
mv e2e-*.js __tests__/e2e/
mv validate-*.js __tests__/integration/

# Move scripts
mv auth-critical-fixes.sh scripts/
```

---

## Risk Assessment

### HIGH RISK Changes (Could break production)
- Moving or renaming `/middleware.ts`
- Modifying `/app` directory structure
- Changing import paths in configuration files
- Deleting or moving `.env` files
- Modifying `next.config.mjs`

### MEDIUM RISK Changes
- Reorganizing `/lib` directory (update imports needed)
- Moving test files (update test scripts)
- Modifying GraphQL schema or resolvers

### LOW RISK Changes
- Deleting test reports and logs
- Moving test files to organized directories
- Removing unused dependencies from package.json
- Cleaning up temporary files

---

## Recommendations

### Immediate Actions (Safe)
1. Delete all test reports and log files in root
2. Create organized test directory structure
3. Move test files to appropriate directories
4. Remove `pnpm-lock.yaml` if using npm

### Future Improvements
1. Implement a `/tests` directory with proper structure
2. Move all scripts to `/scripts` directory
3. Create `/docs` directory for documentation
4. Implement CI/CD pipeline for automated testing
5. Add pre-commit hooks for code quality

### Before Any Major Reorganization
1. Create a full backup
2. Test in development environment
3. Update all import statements
4. Run full test suite
5. Verify build process
6. Test deployment

---

## Circular Dependencies Check

No circular dependencies detected in the current codebase structure.

---

## Module Dependency Graph

### Core Dependencies Flow
```
middleware.ts
    ↓
lib/auth.ts ← app/api/auth/[...nextauth]/route.ts
    ↓
lib/prisma.ts ← [Most API routes and services]
    ↓
Database (PostgreSQL)

app/api/graphql/route.ts
    ↓
graphql/resolvers/*
    ↓
lib/ai/services/* ← AI Integration
    ↓
@anthropic-ai/sdk
```

---

## Conclusion

The project has a well-structured Next.js application with clear separation of concerns. The main risks in reorganization come from:

1. **Fixed Next.js conventions** (app directory, middleware location)
2. **Import path dependencies** (would require updates across many files)
3. **Environment configuration** (must remain at root)

The safest approach is to:
1. Start with cleaning up test files and reports
2. Organize test files into proper directories
3. Keep core application structure intact
4. Document any changes made

This analysis should guide safe reorganization without breaking functionality.