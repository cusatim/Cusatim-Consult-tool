"use client"

import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft, FileText, Sparkles, Brain, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { usePlaybookStore } from "../hooks/usePlaybookStore"
import { useAIQuestionnaire } from "../hooks/useAIQuestionnaire"
import { PlaybookApi } from "../api/PlaybookApi"
import { QuestionForm } from "./QuestionForm"
import { EnhancedQuestionForm } from "./EnhancedQuestionForm"
import { PlaybookPreview } from "./PlaybookPreview"
import { CompletedPlaybook } from "./CompletedPlaybook"
import ProfileOnboarding from "./ProfileOnboarding"
import TemplateSelection from "./TemplateSelection"
import { GamificationPanel } from "./GamificationPanel"
import { CompanyContext } from "./CompanyContext"
import type { UserProfile, GamificationState, ProgressMetrics, EnhancedQuestion } from "../types/enhanced"
import type { SimpleUserProfile } from "@/features/onboarding/types"
import type { PlaybookTemplate } from "../data/templates"
import { getTemplateById } from "../data/templates"
import { onboardingService } from "@/features/onboarding/api/onboarding"

interface PlaybookCreatorProps {
  onBack?: () => void
}

export default function PlaybookCreator({ onBack }: PlaybookCreatorProps) {
  const searchParams = useSearchParams()
  const templateId = searchParams.get('template')
  const skipTemplate = searchParams.get('skip') === 'true'
  
  const [showWelcome, setShowWelcome] = useState(false)
  const [showTemplateSelection, setShowTemplateSelection] = useState(false)
  const [showProfileOnboarding, setShowProfileOnboarding] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportSuccess, setExportSuccess] = useState(false)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [simpleProfile, setSimpleProfile] = useState<SimpleUserProfile | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<PlaybookTemplate | null>(null)
  const [useAIMode, setUseAIMode] = useState(false)
  const [currentAIQuestion, setCurrentAIQuestion] = useState<EnhancedQuestion | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  
  // Gamification state
  const [gamificationState, setGamificationState] = useState<GamificationState>({
    points: 0,
    level: 1,
    badges: [],
    streakDays: 1,
    achievements: [],
    confidenceScore: 0.7
  })
  
  const [progressMetrics, setProgressMetrics] = useState<ProgressMetrics>({
    sectionsCompleted: 0,
    totalSections: 10,
    questionsAnswered: 0,
    totalQuestions: 0,
    timeSpent: 0,
    averageConfidence: 0.7,
    completionVelocity: 0
  })

  const {
    currentQuestionId,
    answers,
    isPlaybookCompleted,
    setCurrentQuestion,
    isComplete,
    markPlaybookComplete,
    reset,
  } = usePlaybookStore()

  // Load user profile and handle template on mount
  useEffect(() => {
    const loadProfileAndTemplate = async () => {
      setIsLoadingProfile(true)
      try {
        // Try to fetch user's simple profile
        const response = await onboardingService.getUserProfile()
        if (response.success && response.data) {
          // Validate organizationSize to ensure type safety
          const orgSize = response.data.organizationSize
          const validOrgSize = orgSize === 'startup' || orgSize === 'smb' || orgSize === 'enterprise' 
            ? orgSize 
            : null
            
          setSimpleProfile({
            industry: response.data.industry,
            role: response.data.role,
            organizationSize: validOrgSize,
            techComfortLevel: response.data.techComfortLevel || 5
          })
        } else {
          // Handle case where profile doesn't exist or API call failed
          console.warn('Could not load user profile:', response.error)
          setSimpleProfile(null)
        }

        // Check if template was specified
        if (templateId) {
          const template = getTemplateById(templateId)
          if (template) {
            setSelectedTemplate(template)
            // Skip welcome and template selection, go straight to questionnaire
            setShowWelcome(false)
            setShowTemplateSelection(false)
            setShowProfileOnboarding(false)
            // Start with template context
            handleTemplateSelected(template)
          } else {
            // Template not found, show selection
            setShowTemplateSelection(true)
          }
        } else if (skipTemplate) {
          // Skip template selection, show profile onboarding
          setShowProfileOnboarding(true)
        } else {
          // Show template selection by default
          setShowTemplateSelection(true)
        }
      } catch (error) {
        console.error('Error loading profile:', error)
        // Still show template selection even if profile fails
        if (!templateId) {
          setShowTemplateSelection(true)
        }
      } finally {
        setIsLoadingProfile(false)
      }
    }

    loadProfileAndTemplate()
  }, [templateId, skipTemplate])

  // AI Questionnaire hook
  const aiQuestionnaire = useAIQuestionnaire({
    onQuestionGenerated: (question) => {
      setCurrentAIQuestion(question)
      // Award points for AI question generation
      setGamificationState(prev => ({
        ...prev,
        points: prev.points + 10
      }))
    },
    onSessionComplete: (session) => {
      markPlaybookComplete()
      // Award completion bonus
      setGamificationState(prev => ({
        ...prev,
        points: prev.points + 100,
        badges: [...prev.badges, {
          id: 'completion-master',
          name: 'Completion Master',
          description: 'Completed your first AI-powered playbook',
          icon: '🏆',
          rarity: 'epic',
          earnedAt: new Date()
        }]
      }))
    },
    onError: (error) => {
      console.error('AI Questionnaire error:', error)
    }
  })

  // Check if playbook should be completed
  useEffect(() => {
    if (isComplete() && !isPlaybookCompleted) {
      markPlaybookComplete()
    }
  }, [answers, isComplete, isPlaybookCompleted, markPlaybookComplete])

  // Track time spent
  useEffect(() => {
    const interval = setInterval(() => {
      setProgressMetrics(prev => ({
        ...prev,
        timeSpent: prev.timeSpent + 1
      }))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const handleStartQuestionnaire = () => {
    setShowWelcome(false)
    if (selectedTemplate) {
      // If template is selected, skip profile onboarding and start questionnaire
      startQuestionnaireWithTemplate(selectedTemplate)
    } else {
      setShowProfileOnboarding(true)
    }
  }

  const handleTemplateSelected = (template: PlaybookTemplate) => {
    setSelectedTemplate(template)
    setShowTemplateSelection(false)
    // Start questionnaire with template context
    startQuestionnaireWithTemplate(template)
  }

  const startQuestionnaireWithTemplate = async (template: PlaybookTemplate) => {
    // Set up AI mode if profile exists
    if (simpleProfile) {
      const enrichedProfile: UserProfile = {
        ...simpleProfile,
        primaryGoals: [`Implement ${template.name}`, ...template.outcomes.slice(0, 2)],
        challenges: template.prerequisites || [],
        riskTolerance: simpleProfile.techComfortLevel,
        timeline: `${template.estimatedTime} minutes`,
        budget: null,
        currentTools: [],
        teamSize: null,
        decisionMakingProcess: null,
        complianceRequirements: template.category === 'compliance' ? ['Industry standards'] : [],
        successMetrics: template.outcomes
      }
      setUserProfile(enrichedProfile)
      setUseAIMode(true)
      
      try {
        await aiQuestionnaire.initializeProfile(enrichedProfile)
        await aiQuestionnaire.startSession()
      } catch (error) {
        console.error('Failed to start AI session with template:', error)
        // Fallback to regular questionnaire with template questions
        setUseAIMode(false)
        if (template.questions?.initial?.length) {
          setCurrentQuestion(template.questions.initial[0])
        } else {
          setCurrentQuestion("welcome")
        }
      }
    } else {
      // No profile, use standard questionnaire with template context
      setUseAIMode(false)
      if (template.questions?.initial?.length) {
        setCurrentQuestion(template.questions.initial[0])
      } else {
        setCurrentQuestion("welcome")
      }
    }
  }

  const handleProfileComplete = async (profile: UserProfile) => {
    setUserProfile(profile)
    setShowProfileOnboarding(false)
    setUseAIMode(true)
    
    // Initialize AI session with profile
    try {
      await aiQuestionnaire.initializeProfile(profile)
      await aiQuestionnaire.startSession()
    } catch (error) {
      console.error('Failed to start AI session:', error)
      // Fallback to regular questionnaire
      setUseAIMode(false)
      setCurrentQuestion("welcome")
    }
  }

  const handleSkipProfile = () => {
    setShowProfileOnboarding(false)
    if (selectedTemplate && selectedTemplate.questions?.initial?.length) {
      setCurrentQuestion(selectedTemplate.questions.initial[0])
    } else {
      setCurrentQuestion("welcome")
    }
    setUseAIMode(false)
  }

  const handleSkipTemplateSelection = () => {
    setShowTemplateSelection(false)
    setShowProfileOnboarding(true)
  }

  const handleBackToDashboard = () => {
    if (onBack) {
      onBack()
    }
  }

  const handleExportPlaybook = async () => {
    setIsExporting(true)
    try {
      const playbook = await PlaybookApi.generatePlaybook(answers)
      const blob = await PlaybookApi.exportPlaybook(playbook, "markdown")

      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${playbook.title.replace(/\s+/g, "_")}.md`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setExportSuccess(true)
      setTimeout(() => setExportSuccess(false), 2000)
    } catch (error) {
      console.error("Export failed:", error)
    } finally {
      setIsExporting(false)
    }
  }

  const handleStartOver = () => {
    reset()
    setShowWelcome(false)
    setShowTemplateSelection(true)
    setShowProfileOnboarding(false)
    setShowExport(false)
    setUseAIMode(false)
    setCurrentAIQuestion(null)
    setUserProfile(null)
    setSelectedTemplate(null)
    setGamificationState({
      points: 0,
      level: 1,
      badges: [],
      streakDays: 1,
      achievements: [],
      confidenceScore: 0.7
    })
  }

  const handleAIQuestionSubmit = async (value: any) => {
    if (!currentAIQuestion) return
    
    try {
      await aiQuestionnaire.submitResponse(currentAIQuestion.id, value, {
        confidence: gamificationState.confidenceScore
      })
      
      // Update metrics
      setProgressMetrics(prev => ({
        ...prev,
        questionsAnswered: prev.questionsAnswered + 1,
        completionVelocity: (prev.questionsAnswered + 1) / (prev.timeSpent / 60)
      }))
      
      // Award points
      setGamificationState(prev => ({
        ...prev,
        points: prev.points + 20
      }))
    } catch (error) {
      console.error('Failed to submit response:', error)
    }
  }

  const totalQuestions = useAIMode 
    ? aiQuestionnaire.session?.totalQuestions || 10
    : Object.keys(answers).length
  const progress = totalQuestions > 0 ? Math.min((totalQuestions / 10) * 100, 100) : 0

  // Show loading state
  if (isLoadingProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your personalized experience...</p>
        </div>
      </div>
    )
  }

  // Show completed playbook when questionnaire is finished
  if (isPlaybookCompleted) {
    return <CompletedPlaybook onBack={handleBackToDashboard} onStartOver={handleStartOver} userProfile={userProfile} />
  }

  // Show template selection
  if (showTemplateSelection) {
    return (
      <TemplateSelection
        userProfile={simpleProfile}
        onSelectTemplate={handleTemplateSelected}
        onSkipSelection={handleSkipTemplateSelection}
      />
    )
  }

  // Show profile onboarding
  if (showProfileOnboarding) {
    return (
      <ProfileOnboarding 
        onComplete={handleProfileComplete}
        onSkip={handleSkipProfile}
      />
    )
  }

  // Show welcome screen (now rarely shown)
  if (showWelcome) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto text-center"
        >
          <div className="mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <FileText className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">AI-Powered Playbook Creator</h1>
            <p className="text-xl text-gray-600 mb-4">
              Transform your strategic initiatives into actionable playbooks with our intelligent questionnaire system.
            </p>
            <div className="flex items-center justify-center space-x-6 text-sm text-gray-500 mb-8">
              <div className="flex items-center space-x-2">
                <Brain className="w-4 h-4" />
                <span>AI-Powered Questions</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4" />
                <span>Stakeholder Insights</span>
              </div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4" />
                <span>Personalized Guidance</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={handleStartQuestionnaire}
              size="lg"
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white px-8 py-3 text-lg"
            >
              Start Questionnaire
            </Button>
            {onBack && (
              <Button
                onClick={handleBackToDashboard}
                variant="outline"
                size="lg"
                className="px-8 py-3 text-lg bg-transparent"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Dashboard
              </Button>
            )}
          </div>
        </motion.div>
      </div>
    )
  }

  // Show questionnaire interface
  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {onBack && (
              <Button onClick={handleBackToDashboard} variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            )}
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                {selectedTemplate ? selectedTemplate.name : (useAIMode ? 'AI-Powered ' : '')}Playbook Creator
              </h1>
              <p className="text-sm text-gray-500">
                {simpleProfile?.industry && simpleProfile?.role ? (
                  <span className="mr-2">
                    Personalized for {simpleProfile.industry} • {simpleProfile.role}
                  </span>
                ) : userProfile && (
                  <span className="mr-2">
                    {userProfile.industry} • {userProfile.role}
                  </span>
                )}
                {selectedTemplate && (
                  <span className="mr-2">
                    {selectedTemplate.icon} {selectedTemplate.category}
                  </span>
                )}
                Question {totalQuestions} of ~10
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            {useAIMode && (
              <Alert className="py-1 px-3 border-0 bg-blue-100">
                <Brain className="w-4 h-4 text-blue-600" />
                <AlertDescription className="text-xs font-medium text-blue-800">
                  AI Mode Active
                </AlertDescription>
              </Alert>
            )}
            <div className="w-32">
              <Progress value={progress} className="h-2" />
            </div>
            <span className="text-sm font-medium text-gray-600">{Math.round(progress)}%</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-6">
        {/* Company Context Banner */}
        {simpleProfile && (
          <CompanyContext 
            profile={simpleProfile}
            selectedTemplate={selectedTemplate}
            className="mb-6"
          />
        )}
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-140px)]">
          {/* Gamification Panel */}
          <div className="lg:col-span-3">
            <GamificationPanel
              state={gamificationState}
              metrics={progressMetrics}
              variant="compact"
              className="h-full"
            />
          </div>

          {/* Question Panel */}
          <Card className="lg:col-span-5 flex flex-col">
            <CardContent className="flex-1 p-6">
              {useAIMode && currentAIQuestion ? (
                <EnhancedQuestionForm
                  question={currentAIQuestion}
                  value={null}
                  onChange={(value) => {}}
                  onNext={() => handleAIQuestionSubmit(null)}
                  isLoading={aiQuestionnaire.isLoading}
                  showEducation={true}
                  confidence={gamificationState.confidenceScore}
                  onConfidenceChange={(conf) => 
                    setGamificationState(prev => ({ ...prev, confidenceScore: conf }))
                  }
                  sessionProgress={{
                    current: progressMetrics.questionsAnswered + 1,
                    total: totalQuestions
                  }}
                />
              ) : (
                <QuestionForm />
              )}
            </CardContent>
          </Card>

          {/* Preview Panel */}
          <Card className="lg:col-span-4 flex flex-col">
            <CardContent className="flex-1 p-6 overflow-hidden">
              <PlaybookPreview />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
