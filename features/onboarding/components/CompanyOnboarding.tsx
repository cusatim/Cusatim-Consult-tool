"use client"

import { useState, useCallback } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { 
  Building2, Globe, Users, Target, Lightbulb, 
  ArrowRight, ArrowLeft, CheckCircle, Loader2,
  Briefcase, Trophy, Zap
} from "lucide-react"
import { cn } from "@/lib/utils"
import { 
  CompanyOnboardingData,
  CompanyOnboardingErrors, 
  OnboardingPhase,
  ONBOARDING_PHASES,
  INDUSTRIES,
  getOrganizationSize
} from "../types"

interface CompanyOnboardingProps {
  onComplete?: (data: CompanyOnboardingData) => void
  className?: string
}

const phaseIcons = {
  foundation: <Building2 className="w-6 h-6" />,
  business: <Target className="w-6 h-6" />,
  role: <Briefcase className="w-6 h-6" />
}

const phaseColors = {
  foundation: "from-blue-500 to-cyan-500",
  business: "from-green-500 to-emerald-500", 
  role: "from-purple-500 to-pink-500"
}

/**
 * @component CompanyOnboarding  
 * @purpose Comprehensive 3-phase onboarding to build detailed company foundation
 * @context Replaces simple onboarding with rich company profiling experience
 * @phases Foundation (company basics) → Business (context) → Role (user specifics)
 * @performance Progressive disclosure, client-side validation, <500ms API calls
 */
export default function CompanyOnboarding({ onComplete, className }: CompanyOnboardingProps) {
  const { update } = useSession()
  const router = useRouter()
  const [currentPhase, setCurrentPhase] = useState<OnboardingPhase>('foundation')
  const [completedPhases, setCompletedPhases] = useState<OnboardingPhase[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<CompanyOnboardingErrors>({})
  
  const [formData, setFormData] = useState<Partial<CompanyOnboardingData>>({})

  // Get current phase configuration
  const currentPhaseConfig = ONBOARDING_PHASES.find(p => p.phase === currentPhase)!
  const currentPhaseIndex = ONBOARDING_PHASES.findIndex(p => p.phase === currentPhase)
  const progressPercentage = ((currentPhaseIndex + 1) / ONBOARDING_PHASES.length) * 100

  // Validate current phase
  const validatePhase = useCallback((phase: OnboardingPhase): boolean => {
    const newErrors: CompanyOnboardingErrors = {}
    
    if (phase === 'foundation') {
      if (!formData.companyName?.trim()) newErrors.companyName = "Company name is required"
      if (!formData.companyWebsite?.trim()) newErrors.companyWebsite = "Company website is required"
      if (!formData.industry?.trim()) newErrors.industry = "Industry is required"
      if (!formData.employeeCount?.trim()) newErrors.employeeCount = "Employee count is required"
      if (!formData.yearlyGoals?.trim()) newErrors.yearlyGoals = "Yearly goals are required"
    }
    
    if (phase === 'business') {
      if (!formData.mainCustomers?.trim()) newErrors.mainCustomers = "Customer description is required"
      if (!formData.biggestChallenge?.trim()) newErrors.biggestChallenge = "Biggest challenge is required"
      if (!formData.competitiveDifference?.trim()) newErrors.competitiveDifference = "Competitive difference is required"
    }
    
    if (phase === 'role') {
      if (!formData.userRole?.trim()) newErrors.userRole = "Your role is required"
      if (!formData.personalGoals?.trim()) newErrors.personalGoals = "Personal goals are required"
      if (!formData.roleChallenges?.trim()) newErrors.roleChallenges = "Role challenges are required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  // Handle field updates
  const updateField = useCallback((field: keyof CompanyOnboardingData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }, [errors])

  // Handle next phase
  const handleNext = useCallback(() => {
    if (!validatePhase(currentPhase)) return

    // Mark current phase as completed
    if (!completedPhases.includes(currentPhase)) {
      setCompletedPhases(prev => [...prev, currentPhase])
    }

    // Move to next phase
    const nextPhaseIndex = currentPhaseIndex + 1
    if (nextPhaseIndex < ONBOARDING_PHASES.length) {
      setCurrentPhase(ONBOARDING_PHASES[nextPhaseIndex].phase)
    }
  }, [currentPhase, currentPhaseIndex, validatePhase, completedPhases])

  // Handle previous phase
  const handlePrevious = useCallback(() => {
    const prevPhaseIndex = currentPhaseIndex - 1
    if (prevPhaseIndex >= 0) {
      setCurrentPhase(ONBOARDING_PHASES[prevPhaseIndex].phase)
    }
  }, [currentPhaseIndex])

  // Handle form completion
  const handleComplete = useCallback(async () => {
    if (!validatePhase(currentPhase)) return

    setIsLoading(true)
    try {
      // Complete form data
      const completeData = formData as CompanyOnboardingData
      
      // Call API to save comprehensive company profile
      const response = await fetch('/api/onboarding/company', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(completeData),
      })
      
      const result = await response.json()
      
      if (response.ok && result.success) {
        console.log('Company onboarding completed successfully')
        
        // Trigger session refresh to update JWT token with onboarding status
        await update()
        
        // Use Next.js router for navigation
        router.push('/dashboard')
      } else {
        console.error('Company onboarding failed:', result.error)
        setErrors({ general: result.error || 'Failed to complete onboarding. Please try again.' })
        return
      }
      
      // Also call the optional callback
      onComplete?.(completeData)
    } catch (error) {
      console.error('Error completing onboarding:', error)
      setErrors({ general: 'Failed to complete onboarding. Please check your connection and try again.' })
    } finally {
      setIsLoading(false)
    }
  }, [currentPhase, validatePhase, formData, onComplete])

  const isLastPhase = currentPhaseIndex === ONBOARDING_PHASES.length - 1

  return (
    <div className={cn("max-w-2xl mx-auto p-6", className)}>
      {/* Progress Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-900">Build Your Company Profile</h1>
          <span className="text-sm text-gray-600">
            {currentPhaseIndex + 1} of {ONBOARDING_PHASES.length}
          </span>
        </div>
        
        <Progress value={progressPercentage} className="mb-6" />
        
        {/* Phase Navigation */}
        <div className="flex items-center justify-between">
          {ONBOARDING_PHASES.map((phase, index) => (
            <div key={phase.phase} className="flex items-center">
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors",
                index <= currentPhaseIndex 
                  ? `bg-gradient-to-r ${phaseColors[phase.phase]} text-white`
                  : "bg-gray-200 text-gray-600"
              )}>
                {completedPhases.includes(phase.phase) ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  index + 1
                )}
              </div>
              {index < ONBOARDING_PHASES.length - 1 && (
                <div className={cn(
                  "w-16 h-0.5 mx-2",
                  index < currentPhaseIndex ? "bg-green-400" : "bg-gray-300"
                )} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Phase Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentPhase}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          <Card>
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className={cn(
                  "w-12 h-12 rounded-lg flex items-center justify-center bg-gradient-to-r text-white",
                  phaseColors[currentPhase]
                )}>
                  {phaseIcons[currentPhase]}
                </div>
                <div>
                  <CardTitle className="text-xl">{currentPhaseConfig.title}</CardTitle>
                  <CardDescription>{currentPhaseConfig.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-6">
              
              {/* General Error Display */}
              {errors.general && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{errors.general}</p>
                </div>
              )}
              
              {/* Phase 1: Foundation */}
              {currentPhase === 'foundation' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="companyName">What's your company name? *</Label>
                    <Input
                      id="companyName"
                      value={formData.companyName || ''}
                      onChange={(e) => updateField('companyName', e.target.value)}
                      placeholder="e.g. Acme Corporation"
                      className={errors.companyName ? "border-red-500" : ""}
                    />
                    {errors.companyName && (
                      <p className="text-sm text-red-600">{errors.companyName}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="companyWebsite">What's your company website? *</Label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                      <Input
                        id="companyWebsite"
                        type="url"
                        value={formData.companyWebsite || ''}
                        onChange={(e) => updateField('companyWebsite', e.target.value)}
                        placeholder="https://company.com"
                        className={cn("pl-10", errors.companyWebsite ? "border-red-500" : "")}
                      />
                    </div>
                    {errors.companyWebsite && (
                      <p className="text-sm text-red-600">{errors.companyWebsite}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="industry">What industry best describes what you do? *</Label>
                    <Select
                      value={formData.industry || ''}
                      onValueChange={(value) => updateField('industry', value)}
                    >
                      <SelectTrigger className={errors.industry ? "border-red-500" : ""}>
                        <SelectValue placeholder="Select your industry" />
                      </SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map(industry => (
                          <SelectItem key={industry} value={industry}>
                            {industry}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.industry && (
                      <p className="text-sm text-red-600">{errors.industry}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="employeeCount">How many people work at your company? *</Label>
                    <Input
                      id="employeeCount"
                      type="number"
                      value={formData.employeeCount || ''}
                      onChange={(e) => updateField('employeeCount', e.target.value)}
                      placeholder="e.g. 25"
                      className={errors.employeeCount ? "border-red-500" : ""}
                    />
                    {errors.employeeCount && (
                      <p className="text-sm text-red-600">{errors.employeeCount}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="yearlyGoals">What are your company's main goals this year? *</Label>
                    <Textarea
                      id="yearlyGoals"
                      value={formData.yearlyGoals || ''}
                      onChange={(e) => updateField('yearlyGoals', e.target.value)}
                      placeholder="e.g. Grow revenue by 50%, expand to new markets, improve customer satisfaction..."
                      rows={3}
                      className={errors.yearlyGoals ? "border-red-500" : ""}
                    />
                    {errors.yearlyGoals && (
                      <p className="text-sm text-red-600">{errors.yearlyGoals}</p>
                    )}
                  </div>
                </>
              )}

              {/* Phase 2: Business Context */}
              {currentPhase === 'business' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="mainCustomers">Who are your main customers? *</Label>
                    <Textarea
                      id="mainCustomers"
                      value={formData.mainCustomers || ''}
                      onChange={(e) => updateField('mainCustomers', e.target.value)}
                      placeholder="e.g. Small business owners who need help with digital marketing..."
                      rows={3}
                      className={errors.mainCustomers ? "border-red-500" : ""}
                    />
                    {errors.mainCustomers && (
                      <p className="text-sm text-red-600">{errors.mainCustomers}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="biggestChallenge">What's your company's biggest challenge right now? *</Label>
                    <Textarea
                      id="biggestChallenge"
                      value={formData.biggestChallenge || ''}
                      onChange={(e) => updateField('biggestChallenge', e.target.value)}
                      placeholder="e.g. Finding qualified talent, managing cash flow, scaling processes..."
                      rows={3}
                      className={errors.biggestChallenge ? "border-red-500" : ""}
                    />
                    {errors.biggestChallenge && (
                      <p className="text-sm text-red-600">{errors.biggestChallenge}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="competitiveDifference">What makes your company different from competitors? *</Label>
                    <Textarea
                      id="competitiveDifference"
                      value={formData.competitiveDifference || ''}
                      onChange={(e) => updateField('competitiveDifference', e.target.value)}
                      placeholder="e.g. Personal service, innovative technology, 20 years experience..."
                      rows={3}
                      className={errors.competitiveDifference ? "border-red-500" : ""}
                    />
                    {errors.competitiveDifference && (
                      <p className="text-sm text-red-600">{errors.competitiveDifference}</p>
                    )}
                  </div>
                </>
              )}

              {/* Phase 3: Role */}
              {currentPhase === 'role' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="userRole">What's your role/title at the company? *</Label>
                    <Input
                      id="userRole"
                      value={formData.userRole || ''}
                      onChange={(e) => updateField('userRole', e.target.value)}
                      placeholder="e.g. CEO, Marketing Director, Operations Manager..."
                      className={errors.userRole ? "border-red-500" : ""}
                    />
                    {errors.userRole && (
                      <p className="text-sm text-red-600">{errors.userRole}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="personalGoals">What are you personally trying to accomplish? *</Label>
                    <Textarea
                      id="personalGoals"
                      value={formData.personalGoals || ''}
                      onChange={(e) => updateField('personalGoals', e.target.value)}
                      placeholder="e.g. Streamline operations, build better team processes, increase revenue..."
                      rows={3}
                      className={errors.personalGoals ? "border-red-500" : ""}
                    />
                    {errors.personalGoals && (
                      <p className="text-sm text-red-600">{errors.personalGoals}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="roleChallenges">What strategic challenges do you face in your role? *</Label>
                    <Textarea
                      id="roleChallenges"
                      value={formData.roleChallenges || ''}
                      onChange={(e) => updateField('roleChallenges', e.target.value)}
                      placeholder="e.g. Time management, team alignment, resource allocation..."
                      rows={3}
                      className={errors.roleChallenges ? "border-red-500" : ""}
                    />
                    {errors.roleChallenges && (
                      <p className="text-sm text-red-600">{errors.roleChallenges}</p>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8">
        <Button
          variant="ghost"
          onClick={handlePrevious}
          disabled={currentPhaseIndex === 0}
          className="flex items-center space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Previous</span>
        </Button>

        {isLastPhase ? (
          <Button
            onClick={handleComplete}
            disabled={isLoading}
            className="flex items-center space-x-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <Trophy className="w-4 h-4" />
            <span>Complete Profile</span>
          </Button>
        ) : (
          <Button
            onClick={handleNext}
            className="flex items-center space-x-2"
          >
            <span>Next</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  )
}