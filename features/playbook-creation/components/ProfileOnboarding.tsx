"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Lightbulb, 
  Building2, 
  UserCircle2, 
  ChevronRight, 
  ChevronLeft,
  Sparkles,
  Target,
  Rocket,
  Users,
  FileText,
  Shield,
  ArrowRight
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { UserProfile } from "../types/enhanced"

interface ProfileOnboardingProps {
  onComplete: (profile: UserProfile) => void
  onSkip?: () => void
}

const industries = [
  "Technology",
  "Healthcare",
  "Finance",
  "Retail",
  "Manufacturing",
  "Education",
  "Government",
  "Non-Profit",
  "Media & Entertainment",
  "Transportation",
  "Real Estate",
  "Energy",
  "Other"
]

const initiativeOptions = [
  {
    id: 'exploring',
    icon: Lightbulb,
    title: "We're exploring a new initiative",
    description: "Just starting to understand what's possible",
    color: "from-blue-500 to-cyan-500"
  },
  {
    id: 'strategy',
    icon: Target,
    title: "We have a strategy but need implementation guidance",
    description: "Know where we want to go, need help getting there",
    color: "from-emerald-500 to-green-500"
  },
  {
    id: 'retry',
    icon: Rocket,
    title: "We've tried before but want to do this right",
    description: "Learning from past experiences to succeed this time",
    color: "from-purple-500 to-pink-500"
  },
  {
    id: 'convince',
    icon: Shield,
    title: "We need to convince stakeholders with a solid plan",
    description: "Building a compelling case for change",
    color: "from-orange-500 to-red-500"
  }
]

const roleOptions = [
  {
    id: 'leader',
    icon: UserCircle2,
    title: "I'm leading this initiative",
    description: "Driving the vision and execution"
  },
  {
    id: 'supporter',
    icon: Users,
    title: "I'm supporting the leader",
    description: "Helping to make it happen"
  },
  {
    id: 'documenter',
    icon: FileText,
    title: "I'm documenting for someone else",
    description: "Capturing information for the team"
  },
  {
    id: 'explorer',
    icon: Sparkles,
    title: "I'm exploring options for my team",
    description: "Researching possibilities and approaches"
  }
]

export default function ProfileOnboarding({ onComplete, onSkip }: ProfileOnboardingProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [profile, setProfile] = useState<Partial<UserProfile>>({
    techComfortLevel: 5
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const steps = [
    { title: "Initiative Context", icon: Lightbulb },
    { title: "Organization Profile", icon: Building2 },
    { title: "Your Role", icon: UserCircle2 }
  ]

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {}
    
    switch (step) {
      case 0:
        if (!profile.initiative) {
          newErrors.initiative = "Please select what brings you here"
        }
        break
      case 1:
        if (!profile.industry) {
          newErrors.industry = "Please select your industry"
        }
        if (!profile.organizationSize) {
          newErrors.organizationSize = "Please select your organization size"
        }
        break
      case 2:
        if (!profile.role) {
          newErrors.role = "Please select your role"
        }
        break
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < steps.length - 1) {
        setCurrentStep(currentStep + 1)
      } else {
        onComplete(profile as UserProfile)
      }
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
      setErrors({})
    }
  }

  const progressValue = ((currentStep + 1) / steps.length) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl mb-4"
          >
            <Sparkles className="w-8 h-8 text-white" />
          </motion.div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Let's Create Your Perfect Playbook
          </h1>
          <p className="text-lg text-gray-600">
            A few quick questions to personalize your experience
          </p>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            {steps.map((step, index) => (
              <div
                key={index}
                className={cn(
                  "flex items-center space-x-2",
                  index <= currentStep ? "text-blue-600" : "text-gray-400"
                )}
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                    index < currentStep
                      ? "bg-blue-600 text-white"
                      : index === currentStep
                      ? "bg-blue-100 text-blue-600 ring-2 ring-blue-600"
                      : "bg-gray-100"
                  )}
                >
                  {index < currentStep ? "✓" : index + 1}
                </div>
                <span className="text-sm font-medium hidden sm:inline">
                  {step.title}
                </span>
              </div>
            ))}
          </div>
          <Progress value={progressValue} className="h-2" />
        </div>

        {/* Content */}
        <Card className="border-0 shadow-xl">
          <CardContent className="p-8">
            <AnimatePresence mode="wait">
              {/* Step 1: Initiative Context */}
              {currentStep === 0 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <CardHeader className="px-0 pt-0">
                    <CardTitle className="text-2xl">What brings you here today?</CardTitle>
                    <CardDescription>
                      Understanding your starting point helps us tailor the right approach
                    </CardDescription>
                  </CardHeader>
                  
                  <div className="grid gap-4 mt-6">
                    {initiativeOptions.map((option) => (
                      <motion.div
                        key={option.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Card
                          className={cn(
                            "cursor-pointer transition-all border-2",
                            profile.initiative === option.id
                              ? "border-blue-500 bg-blue-50/50"
                              : "border-gray-200 hover:border-gray-300"
                          )}
                          onClick={() => setProfile({ ...profile, initiative: option.id as any })}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start space-x-4">
                              <div className={cn(
                                "w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center",
                                option.color
                              )}>
                                <option.icon className="w-6 h-6 text-white" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-gray-900 mb-1">
                                  {option.title}
                                </h3>
                                <p className="text-sm text-gray-600">
                                  {option.description}
                                </p>
                              </div>
                              <div className="pt-1">
                                <div className={cn(
                                  "w-5 h-5 rounded-full border-2 transition-all",
                                  profile.initiative === option.id
                                    ? "border-blue-500 bg-blue-500"
                                    : "border-gray-300"
                                )}>
                                  {profile.initiative === option.id && (
                                    <motion.div
                                      initial={{ scale: 0 }}
                                      animate={{ scale: 1 }}
                                      className="w-full h-full rounded-full bg-white scale-50"
                                    />
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                  {errors.initiative && (
                    <p className="text-sm text-red-500 mt-2">{errors.initiative}</p>
                  )}
                </motion.div>
              )}

              {/* Step 2: Organization Profile */}
              {currentStep === 1 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <CardHeader className="px-0 pt-0">
                    <CardTitle className="text-2xl">Tell us about your organization</CardTitle>
                    <CardDescription>
                      This helps us provide industry-specific insights and recommendations
                    </CardDescription>
                  </CardHeader>

                  <div className="space-y-6 mt-6">
                    {/* Industry */}
                    <div>
                      <Label htmlFor="industry" className="text-base font-medium mb-2 block">
                        Industry
                      </Label>
                      <Select
                        value={profile.industry}
                        onValueChange={(value) => setProfile({ ...profile, industry: value })}
                      >
                        <SelectTrigger 
                          id="industry"
                          className={cn(errors.industry && "border-red-500")}
                        >
                          <SelectValue placeholder="Select your industry" />
                        </SelectTrigger>
                        <SelectContent>
                          {industries.map((industry) => (
                            <SelectItem key={industry} value={industry}>
                              {industry}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.industry && (
                        <p className="text-sm text-red-500 mt-1">{errors.industry}</p>
                      )}
                    </div>

                    {/* Organization Size */}
                    <div>
                      <Label className="text-base font-medium mb-3 block">
                        Organization Size
                      </Label>
                      <div className="grid grid-cols-3 gap-4">
                        {[
                          { id: 'startup', label: 'Startup', description: '1-50 employees' },
                          { id: 'smb', label: 'SMB', description: '51-500 employees' },
                          { id: 'enterprise', label: 'Enterprise', description: '500+ employees' }
                        ].map((size) => (
                          <motion.div
                            key={size.id}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            <Card
                              className={cn(
                                "cursor-pointer transition-all border-2",
                                profile.organizationSize === size.id
                                  ? "border-blue-500 bg-blue-50/50"
                                  : "border-gray-200 hover:border-gray-300"
                              )}
                              onClick={() => setProfile({ ...profile, organizationSize: size.id as any })}
                            >
                              <CardContent className="p-4 text-center">
                                <Building2 className="w-8 h-8 mx-auto mb-2 text-gray-600" />
                                <h4 className="font-semibold">{size.label}</h4>
                                <p className="text-xs text-gray-500 mt-1">{size.description}</p>
                              </CardContent>
                            </Card>
                          </motion.div>
                        ))}
                      </div>
                      {errors.organizationSize && (
                        <p className="text-sm text-red-500 mt-2">{errors.organizationSize}</p>
                      )}
                    </div>

                    {/* Tech Comfort Level */}
                    <div>
                      <Label className="text-base font-medium mb-3 block">
                        Technology Comfort Level
                      </Label>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>We avoid tech</span>
                          <span>We embrace innovation</span>
                        </div>
                        <Slider
                          value={[profile.techComfortLevel || 5]}
                          onValueChange={(value) => setProfile({ ...profile, techComfortLevel: value[0] })}
                          min={1}
                          max={10}
                          step={1}
                          className="w-full"
                        />
                        <div className="text-center">
                          <span className="text-2xl font-bold text-blue-600">
                            {profile.techComfortLevel || 5}
                          </span>
                          <span className="text-gray-600">/10</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Role Context */}
              {currentStep === 2 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <CardHeader className="px-0 pt-0">
                    <CardTitle className="text-2xl">What's your role in this initiative?</CardTitle>
                    <CardDescription>
                      We'll adjust our guidance based on your perspective
                    </CardDescription>
                  </CardHeader>

                  <div className="grid gap-4 mt-6">
                    {roleOptions.map((option) => (
                      <motion.div
                        key={option.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <Card
                          className={cn(
                            "cursor-pointer transition-all border-2",
                            profile.role === option.id
                              ? "border-blue-500 bg-blue-50/50"
                              : "border-gray-200 hover:border-gray-300"
                          )}
                          onClick={() => setProfile({ ...profile, role: option.id as any })}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center space-x-4">
                              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                                <option.icon className="w-6 h-6 text-white" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-gray-900 mb-1">
                                  {option.title}
                                </h3>
                                <p className="text-sm text-gray-600">
                                  {option.description}
                                </p>
                              </div>
                              <div className="pt-1">
                                <div className={cn(
                                  "w-5 h-5 rounded-full border-2 transition-all",
                                  profile.role === option.id
                                    ? "border-blue-500 bg-blue-500"
                                    : "border-gray-300"
                                )}>
                                  {profile.role === option.id && (
                                    <motion.div
                                      initial={{ scale: 0 }}
                                      animate={{ scale: 1 }}
                                      className="w-full h-full rounded-full bg-white scale-50"
                                    />
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    ))}
                  </div>
                  {errors.role && (
                    <p className="text-sm text-red-500 mt-2">{errors.role}</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Actions */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              <div className="flex items-center space-x-2">
                {currentStep > 0 && (
                  <Button
                    variant="outline"
                    onClick={handleBack}
                    className="flex items-center space-x-2"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back</span>
                  </Button>
                )}
                {onSkip && currentStep === 0 && (
                  <Button
                    variant="ghost"
                    onClick={onSkip}
                    className="text-gray-500"
                  >
                    Skip for now
                  </Button>
                )}
              </div>
              
              <Button
                onClick={handleNext}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white flex items-center space-x-2"
              >
                <span>{currentStep === steps.length - 1 ? "Get Started" : "Continue"}</span>
                {currentStep === steps.length - 1 ? (
                  <Rocket className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Trust Indicators */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 text-center text-sm text-gray-500"
        >
          <div className="flex items-center justify-center space-x-6">
            <div className="flex items-center space-x-1">
              <Shield className="w-4 h-4" />
              <span>Your data is secure</span>
            </div>
            <div className="flex items-center space-x-1">
              <Users className="w-4 h-4" />
              <span>Trusted by 10,000+ teams</span>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}