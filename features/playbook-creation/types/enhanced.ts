// Enhanced types for AI-powered questionnaire system

export interface UserProfile {
  initiative?: 'exploring' | 'strategy' | 'retry' | 'convince'
  industry: string | null
  organizationSize: 'startup' | 'smb' | 'enterprise' | null
  techComfortLevel: number // 1-10 scale
  role: string | null
  primaryGoals?: string[]
  challenges?: string[]
  riskTolerance?: number
  timeline?: string
  budget?: string | null
  currentTools?: string[]
  teamSize?: number | null
  decisionMakingProcess?: string | null
  complianceRequirements?: string[]
  successMetrics?: string[]
  metadata?: {
    industryOther?: string
    specificGoals?: string[]
    challenges?: string[]
  }
}

export interface QuestionContext {
  whyMatters: string
  stakeholderImpact: string
  bestPractice: string
  examples?: string[]
  commonPitfalls?: string[]
}

export interface QuestionOption {
  id: string
  label: string
  value: string
  helpText?: string
  icon?: string
}

export interface QuestionDependency {
  questionId: string
  condition: 'equals' | 'contains' | 'greaterThan' | 'lessThan'
  value: string | number | string[]
}

export interface EnhancedQuestion {
  id: string
  text: string
  type: 'text' | 'choice' | 'multi-select' | 'scale' | 'matrix' | 'conditional' | 'ranking'
  category?: string
  context: QuestionContext
  options?: QuestionOption[]
  dependencies?: QuestionDependency[]
  validation?: {
    required?: boolean
    minLength?: number
    maxLength?: number
    pattern?: string
    customValidator?: (value: any) => string | null
  }
  metadata?: {
    aiGenerated?: boolean
    confidence?: number
    followUpQuestions?: string[]
  }
}

export interface MatrixQuestion extends EnhancedQuestion {
  type: 'matrix'
  rows: QuestionOption[]
  columns: QuestionOption[]
  allowMultiplePerRow?: boolean
}

export interface ConditionalQuestion extends EnhancedQuestion {
  type: 'conditional'
  conditions: Array<{
    if: QuestionDependency
    then: EnhancedQuestion
  }>
}

export interface QuestionnaireSession {
  id: string
  userProfile: UserProfile
  status: 'in_progress' | 'paused' | 'completed' | 'abandoned'
  currentQuestionIndex: number
  totalQuestions: number
  completionRate: number
  responses: Map<string, any>
  aiContext: {
    themes: string[]
    goals: string[]
    challenges: string[]
    recommendations: string[]
  }
  startedAt: Date
  completedAt?: Date
  updatedAt: Date
}

export interface GamificationState {
  points: number
  level: number
  badges: Badge[]
  streakDays: number
  achievements: Achievement[]
  confidenceScore: number
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  earnedAt?: Date
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

export interface Achievement {
  id: string
  title: string
  description: string
  progress: number
  total: number
  completed: boolean
  reward?: {
    points: number
    badge?: Badge
  }
}

export interface ProgressMetrics {
  sectionsCompleted: number
  totalSections: number
  questionsAnswered: number
  totalQuestions: number
  timeSpent: number
  averageConfidence: number
  completionVelocity: number // questions per minute
}

export interface StakeholderPerspective {
  role: string
  concerns: string[]
  benefits: string[]
  resistancePoints: string[]
  winConditions: string[]
}

export interface OnboardingStep {
  id: string
  title: string
  description: string
  component: React.ComponentType<any>
  validation?: () => boolean
  data?: any
}

export interface TooltipContent {
  title: string
  description: string
  example?: string
  learnMoreUrl?: string
  videoUrl?: string
  relatedQuestions?: string[]
}

export interface AnimationConfig {
  questionTransition: {
    duration: number
    easing: string
  }
  progressAnimation: {
    duration: number
    easing: string
  }
  celebrationAnimation: {
    duration: number
    particles?: number
  }
}