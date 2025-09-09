import { useState, useCallback, useEffect } from 'react'
import { gql } from '@apollo/client'
import { useMutation, useLazyQuery } from '@apollo/client/react'
import type { 
  UserProfile, 
  QuestionnaireSession, 
  EnhancedQuestion,
  QuestionContext 
} from '../types/enhanced'

// GraphQL Queries and Mutations
const CREATE_USER_PROFILE = gql`
  mutation CreateUserProfile($input: CreateUserProfileInput!) {
    createUserProfile(input: $input) {
      id
      userId
      industry
      role
      organizationSize
      techComfortLevel
      riskTolerance
      primaryGoals
      challenges
      preferences
      createdAt
      updatedAt
    }
  }
`

const START_QUESTIONNAIRE = gql`
  mutation StartQuestionnaire($input: StartQuestionnaireInput!) {
    startQuestionnaire(input: $input) {
      id
      status
      currentQuestionIndex
      totalQuestions
      completionRate
      aiContext
      sessionMetadata
      startedAt
    }
  }
`

const GET_NEXT_QUESTION = gql`
  query GetNextQuestion($sessionId: ID!) {
    getNextQuestion(sessionId: $sessionId) {
      question {
        id
        text
        type
        category
        aiPrompt
        dependencies
        metadata
        order
        required
        active
      }
      isGenerated
      reason
      sessionComplete
    }
  }
`

const SUBMIT_RESPONSE = gql`
  mutation SubmitResponse($input: SubmitResponseInput!) {
    submitResponse(input: $input) {
      id
      response
      confidence
      metadata
      createdAt
    }
  }
`

const GENERATE_DYNAMIC_QUESTION = gql`
  mutation GenerateDynamicQuestion($input: GenerateQuestionInput!) {
    generateDynamicQuestion(input: $input) {
      id
      text
      type
      category
      aiPrompt
      dependencies
      metadata
      order
      required
      active
    }
  }
`

const GET_CONTEXT_SUMMARY = gql`
  query GetContextSummary($sessionId: ID!) {
    getContextSummary(sessionId: $sessionId) {
      mainThemes
      userGoals
      challenges
      preferences
      recommendations
    }
  }
`

const GET_SESSION = gql`
  query GetQuestionnaireSession($sessionId: ID!) {
    getQuestionnaireSession(sessionId: $sessionId) {
      id
      status
      currentQuestionIndex
      totalQuestions
      completionRate
      aiContext
      sessionMetadata
      responses {
        id
        response
        confidence
      }
      startedAt
      completedAt
    }
  }
`

interface UseAIQuestionnaireOptions {
  onQuestionGenerated?: (question: EnhancedQuestion) => void
  onSessionComplete?: (session: QuestionnaireSession) => void
  onError?: (error: Error) => void
}

export function useAIQuestionnaire(options: UseAIQuestionnaireOptions = {}) {
  const [session, setSession] = useState<QuestionnaireSession | null>(null)
  const [currentQuestion, setCurrentQuestion] = useState<EnhancedQuestion | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(null)

  // Mutations
  const [createProfile] = useMutation(CREATE_USER_PROFILE)
  const [startQuestionnaire] = useMutation(START_QUESTIONNAIRE)
  const [submitResponseMutation] = useMutation(SUBMIT_RESPONSE)
  const [generateQuestion] = useMutation(GENERATE_DYNAMIC_QUESTION)

  // Queries
  const [getNextQuestion, { loading: loadingNextQuestion }] = useLazyQuery(GET_NEXT_QUESTION)
  const [getContextSummary] = useLazyQuery(GET_CONTEXT_SUMMARY)
  const [getSession] = useLazyQuery(GET_SESSION)

  // Initialize user profile
  const initializeProfile = useCallback(async (userProfile: UserProfile) => {
    try {
      const { data } = await createProfile({
        variables: {
          input: {
            industry: userProfile.industry,
            role: userProfile.role,
            organizationSize: userProfile.organizationSize,
            techComfortLevel: userProfile.techComfortLevel,
            riskTolerance: userProfile.metadata?.riskTolerance || 5,
            primaryGoals: userProfile.metadata?.specificGoals || [],
            challenges: userProfile.metadata?.challenges || [],
            preferences: {
              initiative: userProfile.initiative,
              ...userProfile.metadata
            }
          }
        }
      })
      
      setProfile(data.createUserProfile)
      return data.createUserProfile
    } catch (error) {
      options.onError?.(error as Error)
      throw error
    }
  }, [createProfile, options])

  // Start a new questionnaire session
  const startSession = useCallback(async (profileId?: string, category?: string) => {
    try {
      const { data } = await startQuestionnaire({
        variables: {
          input: {
            userProfileId: profileId || profile?.id,
            category: category || 'general',
            metadata: {
              startTime: new Date().toISOString(),
              source: 'playbook-builder'
            }
          }
        }
      })
      
      const newSession = data.startQuestionnaire
      setSession(newSession)
      
      // Immediately fetch the first question
      await fetchNextQuestion(newSession.id)
      
      return newSession
    } catch (error) {
      options.onError?.(error as Error)
      throw error
    }
  }, [startQuestionnaire, profile, options])

  // Fetch the next question
  const fetchNextQuestion = useCallback(async (sessionId: string) => {
    try {
      setIsGenerating(true)
      const { data } = await getNextQuestion({
        variables: { sessionId }
      })
      
      if (data.getNextQuestion.sessionComplete) {
        // Session is complete
        const sessionData = await getSession({ variables: { sessionId } })
        options.onSessionComplete?.(sessionData.data.getQuestionnaireSession)
        return null
      }
      
      // Transform the question to our enhanced format
      const question = transformToEnhancedQuestion(data.getNextQuestion.question)
      setCurrentQuestion(question)
      options.onQuestionGenerated?.(question)
      
      return question
    } catch (error) {
      options.onError?.(error as Error)
      throw error
    } finally {
      setIsGenerating(false)
    }
  }, [getNextQuestion, getSession, options])

  // Submit a response
  const submitResponse = useCallback(async (
    questionId: string,
    response: any,
    metadata?: any
  ) => {
    if (!session) throw new Error('No active session')
    
    try {
      const { data } = await submitResponseMutation({
        variables: {
          input: {
            sessionId: session.id,
            questionId,
            response,
            metadata: {
              ...metadata,
              timestamp: new Date().toISOString(),
              confidence: metadata?.confidence || 0.8
            }
          }
        }
      })
      
      // Fetch the next question
      await fetchNextQuestion(session.id)
      
      return data.submitResponse
    } catch (error) {
      options.onError?.(error as Error)
      throw error
    }
  }, [session, submitResponseMutation, fetchNextQuestion, options])

  // Generate a dynamic question based on context
  const generateDynamicQuestion = useCallback(async (
    category?: string,
    specificTopic?: string
  ) => {
    if (!session) throw new Error('No active session')
    
    try {
      setIsGenerating(true)
      const { data } = await generateQuestion({
        variables: {
          input: {
            sessionId: session.id,
            category,
            specificTopic,
            questionType: 'SINGLE_CHOICE'
          }
        }
      })
      
      const question = transformToEnhancedQuestion(data.generateDynamicQuestion)
      setCurrentQuestion(question)
      options.onQuestionGenerated?.(question)
      
      return question
    } catch (error) {
      options.onError?.(error as Error)
      throw error
    } finally {
      setIsGenerating(false)
    }
  }, [session, generateQuestion, options])

  // Get context summary
  const getSessionContext = useCallback(async () => {
    if (!session) throw new Error('No active session')
    
    try {
      const { data } = await getContextSummary({
        variables: { sessionId: session.id }
      })
      
      return data.getContextSummary
    } catch (error) {
      options.onError?.(error as Error)
      throw error
    }
  }, [session, getContextSummary, options])

  // Transform GraphQL question to enhanced question format
  const transformToEnhancedQuestion = (question: any): EnhancedQuestion => {
    const context: QuestionContext = {
      whyMatters: question.metadata?.whyMatters || 
        "Understanding this helps us tailor the playbook to your specific needs",
      stakeholderImpact: question.metadata?.stakeholderImpact || 
        "This information affects how different teams will engage with your initiative",
      bestPractice: question.metadata?.bestPractice || 
        "Leading organizations use this insight to drive successful outcomes",
      examples: question.metadata?.examples || [],
      commonPitfalls: question.metadata?.commonPitfalls || []
    }

    return {
      id: question.id,
      text: question.text,
      type: mapQuestionType(question.type),
      category: question.category,
      context,
      options: question.metadata?.options || generateDefaultOptions(question.type),
      dependencies: question.dependencies || [],
      validation: {
        required: question.required,
        ...question.metadata?.validation
      },
      metadata: {
        aiGenerated: true,
        confidence: question.metadata?.confidence || 0.85,
        followUpQuestions: question.metadata?.followUpQuestions || []
      }
    }
  }

  // Map GraphQL question type to our types
  const mapQuestionType = (type: string): EnhancedQuestion['type'] => {
    const typeMap: Record<string, EnhancedQuestion['type']> = {
      'TEXT': 'text',
      'SINGLE_CHOICE': 'choice',
      'MULTIPLE_CHOICE': 'multi-select',
      'SCALE': 'scale',
      'MATRIX': 'matrix',
      'RANKING': 'ranking',
      'BOOLEAN': 'choice'
    }
    return typeMap[type] || 'text'
  }

  // Generate default options for question types
  const generateDefaultOptions = (type: string) => {
    switch (type) {
      case 'BOOLEAN':
        return [
          { id: 'yes', label: 'Yes', value: 'true' },
          { id: 'no', label: 'No', value: 'false' }
        ]
      case 'SCALE':
        return Array.from({ length: 10 }, (_, i) => ({
          id: `scale-${i + 1}`,
          label: String(i + 1),
          value: String(i + 1)
        }))
      default:
        return []
    }
  }

  return {
    // State
    session,
    currentQuestion,
    isGenerating,
    profile,
    
    // Actions
    initializeProfile,
    startSession,
    submitResponse,
    generateDynamicQuestion,
    fetchNextQuestion,
    getSessionContext,
    
    // Loading states
    isLoading: loadingNextQuestion || isGenerating
  }
}

// Hook for managing question flow with AI
export function useQuestionFlow(sessionId?: string) {
  const [questions, setQuestions] = useState<EnhancedQuestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [responses, setResponses] = useState<Map<string, any>>(new Map())

  const ai = useAIQuestionnaire({
    onQuestionGenerated: (question) => {
      setQuestions(prev => [...prev, question])
    }
  })

  const goToNext = useCallback(async () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1)
    } else {
      // Generate next question
      await ai.fetchNextQuestion(sessionId || ai.session?.id || '')
    }
  }, [currentIndex, questions, ai, sessionId])

  const goToPrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
    }
  }, [currentIndex])

  const submitAnswer = useCallback(async (value: any) => {
    const question = questions[currentIndex]
    if (!question) return

    setResponses(new Map(responses.set(question.id, value)))
    
    // Submit to AI and get next question
    await ai.submitResponse(question.id, value)
    await goToNext()
  }, [questions, currentIndex, responses, ai, goToNext])

  return {
    currentQuestion: questions[currentIndex],
    currentIndex,
    totalQuestions: questions.length,
    responses,
    canGoBack: currentIndex > 0,
    canGoForward: currentIndex < questions.length - 1,
    
    goToNext,
    goToPrevious,
    submitAnswer,
    
    isLoading: ai.isLoading,
    session: ai.session
  }
}