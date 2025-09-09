// Enhanced onboarding types - Comprehensive company foundation
// Builds rich company profile for personalized strategic guidance

export interface SimpleUserProfile {
  // Core identification fields (legacy support)
  industry: string | null
  role: string | null  
  organizationSize: 'startup' | 'smb' | 'enterprise' | null
  techComfortLevel: number // 1-10 scale, defaults to 5
}

// New comprehensive company profile
export interface CompanyProfile {
  // Phase 1: Company Foundation
  companyName: string
  companyWebsite: string
  industry: string
  employeeCount: number
  yearlyGoals: string[]

  // Phase 2: Business Context  
  mainCustomers: string
  biggestChallenge: string
  competitiveDifference: string

  // Phase 3: User Role
  userRole: string
  personalGoals: string[]
  roleChallenges: string[]

  // Derived/computed fields
  organizationSize: 'startup' | 'smb' | 'enterprise'
  techComfortLevel: number
}

export interface OnboardingFormData extends SimpleUserProfile {
  // Ensure all fields are present for form handling
  industry: string
  role: string
  organizationSize: 'startup' | 'smb' | 'enterprise'
  techComfortLevel: number
}

// New comprehensive onboarding form data
export interface CompanyOnboardingData {
  // Phase 1: Company Foundation
  companyName: string
  companyWebsite: string
  industry: string
  employeeCount: string // Will be converted to number
  yearlyGoals: string // Comma-separated, will be parsed to array

  // Phase 2: Business Context  
  mainCustomers: string
  biggestChallenge: string
  competitiveDifference: string

  // Phase 3: User Role
  userRole: string
  personalGoals: string // Comma-separated, will be parsed to array
  roleChallenges: string // Comma-separated, will be parsed to array
}

// Onboarding phase types
export type OnboardingPhase = 'foundation' | 'business' | 'role'

export interface OnboardingPhaseData {
  phase: OnboardingPhase
  title: string
  description: string
  fields: string[]
}

// Industry options for dropdown
export const INDUSTRIES = [
  'Technology',
  'Healthcare', 
  'Finance',
  'Retail',
  'Manufacturing',
  'Education',
  'Government',
  'Non-Profit',
  'Media & Entertainment',
  'Transportation',
  'Real Estate',
  'Energy',
  'Other'
] as const

// Role options for dropdown  
export const ROLES = [
  'Executive Leadership',
  'Department Manager',
  'Project Manager',
  'Team Lead',
  'Individual Contributor',
  'Consultant',
  'Other'
] as const

// Organization size options with descriptions
export const ORGANIZATION_SIZES = [
  { 
    value: 'startup' as const, 
    label: 'Startup', 
    description: '1-50 employees' 
  },
  { 
    value: 'smb' as const, 
    label: 'Small to Medium Business', 
    description: '51-500 employees' 
  },
  { 
    value: 'enterprise' as const, 
    label: 'Enterprise', 
    description: '500+ employees' 
  }
] as const

// Form validation errors
export interface OnboardingErrors {
  industry?: string
  role?: string  
  organizationSize?: string
  techComfortLevel?: string
}

// Comprehensive onboarding validation errors
export interface CompanyOnboardingErrors {
  companyName?: string
  companyWebsite?: string
  industry?: string
  employeeCount?: string
  yearlyGoals?: string
  mainCustomers?: string
  biggestChallenge?: string
  competitiveDifference?: string
  userRole?: string
  personalGoals?: string
  roleChallenges?: string
  general?: string  // For general error messages (API errors, network issues, etc.)
}

// Onboarding completion state
export interface OnboardingState {
  isLoading: boolean
  error: string | null
  isComplete: boolean
}

// Enhanced onboarding state with phases
export interface CompanyOnboardingState extends OnboardingState {
  currentPhase: OnboardingPhase
  completedPhases: OnboardingPhase[]
  formData: Partial<CompanyOnboardingData>
}

// Onboarding phase configuration
export const ONBOARDING_PHASES: OnboardingPhaseData[] = [
  {
    phase: 'foundation',
    title: 'Company Foundation',
    description: "Let's build your company profile",
    fields: ['companyName', 'companyWebsite', 'industry', 'employeeCount', 'yearlyGoals']
  },
  {
    phase: 'business',
    title: 'Business Context',
    description: 'Help us understand your business',
    fields: ['mainCustomers', 'biggestChallenge', 'competitiveDifference']
  },
  {
    phase: 'role',
    title: 'Your Role',
    description: 'Now about your role at the company',
    fields: ['userRole', 'personalGoals', 'roleChallenges']
  }
]

// Utility function to convert company data to simple profile format
export function companyProfileToSimple(company: CompanyProfile): SimpleUserProfile {
  return {
    industry: company.industry,
    role: company.userRole,
    organizationSize: company.organizationSize,
    techComfortLevel: company.techComfortLevel
  }
}

// Utility function to determine organization size from employee count
export function getOrganizationSize(employeeCount: number): 'startup' | 'smb' | 'enterprise' {
  if (employeeCount <= 50) return 'startup'
  if (employeeCount <= 500) return 'smb'
  return 'enterprise'
}