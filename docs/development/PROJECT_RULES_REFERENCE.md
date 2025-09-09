Project Rules Reference: 

High level best practices

14 Core Project Rules ✅
Rule 1: Feature-Driven Development (FDD)
Enforcement: All feature-related files (components, hooks, styles, logic, tests) must live under /features/[feature-name]/
Required Structure:
/features/[feature-name]/
├── components/     # UI components
├── hooks/          # Feature-specific hooks  
├── api/            # API service classes
├── types/          # Feature-specific types
└── __tests__/      # Tests
Compliance Check: Every new feature must follow this exact structure.

Rule 2: Lean Pages/Layouts
Enforcement: No logic, data fetching, or feature components in /pages — move them to /features/[feature-name]/
Pages Should Only Contain:

Route handling
Layout components
Provider setup
Feature component imports


Rule 3: Modular Design
Enforcement: Break large components into smaller, reusable subcomponents and hooks inside their respective feature folders
Patterns:

Single-purpose components
Reusable subcomponents
Custom hooks for complex logic
Props interface for all components


Rule 4: DRY Principle
Enforcement: Extract duplicated logic into shared hooks, utilities, or services under /lib/ or /hooks/
Shared Code Locations:

/hooks/ - Reusable utility hooks
/lib/ - Business logic utilities
/components/ui/ - Shared UI components
/types/ - Global type definitions


Rule 5: Single Responsibility
Enforcement: Each file must do one thing well and allow for extension via props or config without internal rewrites
Examples:

One API service per domain
One hook per concern
One component per UI element
Configuration through props


Rule 6: Colocated State
Enforcement: Avoid global state unless necessary; colocate local or feature-specific state inside the feature folder
State Management:

Feature state in feature hooks
Component state for UI concerns
Shared state through props
No global state management


Rule 7: API Logic Isolation
Enforcement: Encapsulate fetch or mutation logic inside /features/[feature]/api.js or /services/ — never inline API calls in components
Required Pattern:
typescript// ✅ Correct
export class CustomersApi {
  static async getAll(): Promise<Customer[]>
  static async create(data: CreateCustomerData): Promise<Customer>
}

// ❌ Incorrect - API call in component
const CustomerList = () => {
  const [customers, setCustomers] = useState([])
  fetch('/api/customers').then(/* ... */)
}

Rule 8: Testable Structure
Enforcement: Ensure all logic and UI components are testable. Prefer colocating tests in __tests__ or *.test.js inside feature folders
Testing Requirements:

Unit tests for API services
Component tests for UI
Integration tests for workflows
Tests colocated with features


Rule 9: Custom Hook Naming
Enforcement: Custom hooks should follow useX naming and encapsulate single-purpose logic to promote reuse
Examples:

useCustomers() - Customer feature state
useFormState() - Form state management
useApiCall() - API request handling


Rule 10: Shared Design System
Enforcement: Reusable UI elements (buttons, modals, etc.) must live in /components/ui/ or /design-system/
UI Component Standards:

Configurable through props
TypeScript interfaces for props
Consistent styling patterns
Accessibility compliance


Rule 11: Type Safety
Enforcement: Props, API responses, and shared data must be strongly typed. Extract shared types to /types/ or /features/[feature]/types.ts
TypeScript Requirements:

No any types
Interface definitions for all data
Strict mode enabled
Prisma-generated types preferred


Rule 12: Clean Code Maintenance
Enforcement: Identify and remove orphaned files, unused imports, and obsolete logic regularly after major updates
Regular Cleanup:

Unused imports removal
Dead code elimination
Orphaned file identification
Dependency optimization


Rule 13: Code Review Mindset
Enforcement: After each AI-driven edit, evaluate for complexity, tight coupling, or unnecessary abstraction
Review Criteria:

Appropriate abstraction levels
Minimal coupling between features
Maintainable complexity
Clear code patterns


Rule 14: Developer Experience
Enforcement: Ensure folder naming, file paths, and code readability support onboarding and long-term clarity
DX Requirements:

Intuitive folder structure
Clear naming conventions
Self-documenting code
Comprehensive documentation


Additional Architectural Rules
Rule 15: Complete Feature Stack
Enforcement: Every feature must have: database model, API routes (CRUD + bulk), TypeScript types, service layer, custom hook, and UI components (List, Form, Details). No feature is complete without all foundation layers.
Rule 16: Instance vs Definition Separation
Enforcement: Dynamic/meta features must handle both object definitions AND object instances with separate API endpoints and data layers. Don't build definition-only systems.
Rule 17: API Service Layer Requirement
Enforcement: Every feature must have a dedicated API service class in /features/[feature]/api/ following the pattern: [entity]Api.ts with methods for all CRUD operations. Never inline API calls in components or hooks.
Rule 18: Integration Verification
Enforcement: New features must integrate with existing systems. Dynamic features must work with actual database tables, not just mock data. Verify end-to-end functionality before considering feature complete.

Compliance Verification
Automated Checks
bash# TypeScript compilation
npm run type-check

# Linting
npm run lint

# Build verification
npm run build

# Test suite
npm test
Manual Verification Checklist

 Feature follows FDD structure
 No logic in pages directory
 Components are properly modularized
 No duplicate code exists
 Single responsibility maintained
 State properly colocated
 API logic isolated in service classes
 Tests colocated with features
 Hooks follow naming conventions
 UI components in shared design system
 TypeScript strictly typed
 No unused code
 Appropriate abstraction levels
 Developer-friendly structure
 Complete feature stack implemented
 Instance/definition separation maintained
 API service layer exists
 Integration verified end-to-end



Violation Response Protocol
Critical Violations (Immediate Fix Required)

Rule 1: Features outside FDD structure
Rule 7: API calls in components
Rule 11: Type safety violations
Rule 15: Incomplete feature stacks

Major Violations (Fix Within Sprint)

Rule 3: Monolithic components
Rule 4: Significant code duplication
Rule 8: Missing test coverage
Rule 18: Integration failures

Minor Violations (Fix During Cleanup)

Rule 12: Unused imports/code
Rule 14: Naming inconsistencies
Rule 13: Over-abstraction


Rule Evolution Process
When Rules Change

Proposal: Either AI identifies need for rule modification
Analysis: Gemini provides impact analysis across codebase
Implementation: Claude updates code to match new rules
Verification: Both verify compliance with updated rules
Documentation: Update all reference materials

Rule Addition Criteria

Addresses recurring architectural issues
Improves developer experience
Enhances code quality or maintainability
Supports business requirements evolution


Performance & Security Standards
Performance Rules

Database queries must be optimized with proper indexes
React components optimized with memo/callback patterns
Bundle size monitored and optimized
API response times under defined thresholds

Security Rules

Input validation and sanitization required
Authentication/authorization properly implemented
SQL injection prevention mandatory
XSS protection implemented


Documentation Standards
Required Documentation

API Documentation: All endpoints documented
Component Documentation: Props and usage examples
Hook Documentation: Purpose and return values
Integration Guides: System interaction patterns

