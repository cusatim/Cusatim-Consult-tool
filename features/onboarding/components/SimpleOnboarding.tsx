"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Loader2, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { useOnboarding } from "../hooks/useOnboarding"
import { INDUSTRIES, ROLES, ORGANIZATION_SIZES } from "../types"

interface SimpleOnboardingProps {
  onComplete?: () => void
  className?: string
}

/**
 * @component SimpleOnboarding
 * @purpose Collects essential user profile data during Phase 0 onboarding flow
 * @context Displayed after user registration to gather industry, role, org size, and tech comfort level
 * @dependencies useOnboarding hook for form state, UI components from shadcn/ui
 * @performance Target <200ms render, form validation on client-side, API call <500ms
 */
export default function SimpleOnboarding({ onComplete, className }: SimpleOnboardingProps) {
  const { formData, setFormData, errors, state, handleSubmit } = useOnboarding()

  const onSubmit = async () => {
    await handleSubmit()
    if (state.isComplete && onComplete) {
      onComplete()
    }
  }

  return (
    <div className={cn("min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4", className)}>
      <Card className="w-full max-w-2xl border-0 shadow-xl">
        <CardHeader className="text-center pb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl mb-4 mx-auto">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-3xl font-bold text-gray-900">
            Welcome! Let's Get Started
          </CardTitle>
          <CardDescription className="text-lg text-gray-600">
            Tell us a bit about yourself to personalize your experience
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Error Message */}
          {state.error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600">
              {state.error}
            </div>
          )}

          {/* Industry Selection */}
          <div className="space-y-2">
            <Label htmlFor="industry" className="text-base font-medium">
              Industry
            </Label>
            <Select
              value={formData.industry}
              onValueChange={(value) => setFormData({ industry: value })}
            >
              <SelectTrigger 
                id="industry"
                className={cn(errors.industry && "border-red-500")}
              >
                <SelectValue placeholder="Select your industry" />
              </SelectTrigger>
              <SelectContent>
                {INDUSTRIES.map((industry) => (
                  <SelectItem key={industry} value={industry}>
                    {industry}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.industry && (
              <p className="text-sm text-red-500">{errors.industry}</p>
            )}
          </div>

          {/* Role Selection */}
          <div className="space-y-2">
            <Label htmlFor="role" className="text-base font-medium">
              Role
            </Label>
            <Select
              value={formData.role}
              onValueChange={(value) => setFormData({ role: value })}
            >
              <SelectTrigger 
                id="role"
                className={cn(errors.role && "border-red-500")}
              >
                <SelectValue placeholder="Select your role" />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-sm text-red-500">{errors.role}</p>
            )}
          </div>

          {/* Organization Size */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Organization Size</Label>
            <RadioGroup
              value={formData.organizationSize}
              onValueChange={(value) => setFormData({ organizationSize: value as any })}
              className="grid grid-cols-3 gap-4"
            >
              {ORGANIZATION_SIZES.map((size) => (
                <div key={size.value} className="flex items-center space-x-2">
                  <RadioGroupItem 
                    value={size.value} 
                    id={size.value}
                    className={cn(errors.organizationSize && "border-red-500")}
                  />
                  <div className="grid gap-1.5 leading-none">
                    <Label
                      htmlFor={size.value}
                      className="text-sm font-medium leading-none cursor-pointer"
                    >
                      {size.label}
                    </Label>
                    <p className="text-xs text-gray-500">
                      {size.description}
                    </p>
                  </div>
                </div>
              ))}
            </RadioGroup>
            {errors.organizationSize && (
              <p className="text-sm text-red-500">{errors.organizationSize}</p>
            )}
          </div>

          {/* Tech Comfort Level */}
          <div className="space-y-3">
            <Label className="text-base font-medium">
              Technology Comfort Level
            </Label>
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Avoid tech</span>
                <span>Embrace innovation</span>
              </div>
              <Slider
                value={[formData.techComfortLevel]}
                onValueChange={(value) => setFormData({ techComfortLevel: value[0] })}
                min={1}
                max={10}
                step={1}
                className="w-full"
              />
              <div className="text-center">
                <span className="text-2xl font-bold text-blue-600">
                  {formData.techComfortLevel}
                </span>
                <span className="text-gray-600">/10</span>
              </div>
            </div>
            {errors.techComfortLevel && (
              <p className="text-sm text-red-500">{errors.techComfortLevel}</p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <Button 
              onClick={onSubmit}
              disabled={state.isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white"
            >
              {state.isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Getting Started...
                </>
              ) : (
                'Complete Setup'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}