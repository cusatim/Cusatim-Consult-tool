"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  CheckCircle2,
  Loader2,
  AlertCircle,
  Star,
  Zap,
  Brain,
  Target,
  TrendingUp
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { cn } from "@/lib/utils"
import { EducationalTooltip, InlineHelp } from "./EducationalTooltip"
import type { EnhancedQuestion, QuestionOption, MatrixQuestion, ConditionalQuestion } from "../types/enhanced"

interface EnhancedQuestionFormProps {
  question: EnhancedQuestion
  value?: any
  onChange: (value: any) => void
  onNext: () => void
  onPrevious?: () => void
  isLoading?: boolean
  showEducation?: boolean
  confidence?: number
  onConfidenceChange?: (confidence: number) => void
  canGoBack?: boolean
  canGoForward?: boolean
  sessionProgress?: {
    current: number
    total: number
  }
}

export function EnhancedQuestionForm({
  question,
  value,
  onChange,
  onNext,
  onPrevious,
  isLoading = false,
  showEducation = true,
  confidence = 0.7,
  onConfidenceChange,
  canGoBack = false,
  canGoForward = true,
  sessionProgress
}: EnhancedQuestionFormProps) {
  const [localValue, setLocalValue] = useState(value)
  const [errors, setErrors] = useState<string[]>([])
  const [showConfidence, setShowConfidence] = useState(false)
  const [animateIn, setAnimateIn] = useState(true)

  useEffect(() => {
    setLocalValue(value)
    setAnimateIn(true)
  }, [question.id, value])

  const handleValueChange = (newValue: any) => {
    setLocalValue(newValue)
    onChange(newValue)
    setErrors([])
  }

  const validateAnswer = (): boolean => {
    const newErrors: string[] = []
    
    if (question.validation?.required && !localValue) {
      newErrors.push("This question is required")
    }
    
    if (question.type === 'text' && localValue) {
      const text = String(localValue)
      if (question.validation?.minLength && text.length < question.validation.minLength) {
        newErrors.push(`Minimum ${question.validation.minLength} characters required`)
      }
      if (question.validation?.maxLength && text.length > question.validation.maxLength) {
        newErrors.push(`Maximum ${question.validation.maxLength} characters allowed`)
      }
      if (question.validation?.pattern) {
        const regex = new RegExp(question.validation.pattern)
        if (!regex.test(text)) {
          newErrors.push("Please enter a valid format")
        }
      }
    }
    
    if (question.validation?.customValidator) {
      const error = question.validation.customValidator(localValue)
      if (error) newErrors.push(error)
    }
    
    setErrors(newErrors)
    return newErrors.length === 0
  }

  const handleNext = () => {
    if (validateAnswer()) {
      onNext()
    }
  }

  const renderQuestionInput = () => {
    switch (question.type) {
      case 'choice':
        return (
          <RadioGroup
            value={localValue || ""}
            onValueChange={handleValueChange}
            className="space-y-3"
          >
            {question.options?.map((option, index) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  className={cn(
                    "cursor-pointer transition-all border-2",
                    localValue === option.value
                      ? "border-blue-500 bg-blue-50/50 shadow-md"
                      : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                  )}
                  onClick={() => handleValueChange(option.value)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <RadioGroupItem 
                        value={option.value} 
                        id={option.id}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <Label 
                          htmlFor={option.id} 
                          className="text-base font-medium cursor-pointer block mb-1"
                        >
                          {option.label}
                        </Label>
                        {option.helpText && (
                          <p className="text-sm text-gray-600">{option.helpText}</p>
                        )}
                      </div>
                      {option.icon && (
                        <div className="text-2xl">{option.icon}</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </RadioGroup>
        )

      case 'multi-select':
        return (
          <div className="space-y-3">
            {question.options?.map((option, index) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card
                  className={cn(
                    "cursor-pointer transition-all border-2",
                    (localValue as string[])?.includes(option.value)
                      ? "border-blue-500 bg-blue-50/50 shadow-md"
                      : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                  )}
                  onClick={() => {
                    const current = (localValue as string[]) || []
                    if (current.includes(option.value)) {
                      handleValueChange(current.filter(v => v !== option.value))
                    } else {
                      handleValueChange([...current, option.value])
                    }
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id={option.id}
                        checked={(localValue as string[])?.includes(option.value) || false}
                        onCheckedChange={(checked) => {
                          const current = (localValue as string[]) || []
                          if (checked) {
                            handleValueChange([...current, option.value])
                          } else {
                            handleValueChange(current.filter(v => v !== option.value))
                          }
                        }}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <Label 
                          htmlFor={option.id} 
                          className="text-base font-medium cursor-pointer block mb-1"
                        >
                          {option.label}
                        </Label>
                        {option.helpText && (
                          <p className="text-sm text-gray-600">{option.helpText}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )

      case 'scale':
        return (
          <div className="space-y-6">
            <div className="px-4">
              <Slider
                value={[localValue || 5]}
                onValueChange={(value) => handleValueChange(value[0])}
                min={1}
                max={10}
                step={1}
                className="w-full"
              />
            </div>
            <div className="flex justify-between items-center px-4">
              <span className="text-sm text-gray-600">Not at all</span>
              <div className="flex items-center space-x-2">
                <motion.div
                  key={localValue}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className="text-center"
                >
                  <div className="text-3xl font-bold text-blue-600">{localValue || 5}</div>
                  <div className="text-xs text-gray-500">out of 10</div>
                </motion.div>
              </div>
              <span className="text-sm text-gray-600">Extremely</span>
            </div>
            <div className="grid grid-cols-10 gap-1 px-4">
              {Array.from({ length: 10 }, (_, i) => (
                <div
                  key={i}
                  className={cn(
                    "h-2 rounded-full transition-colors",
                    i < (localValue || 5)
                      ? "bg-gradient-to-r from-blue-500 to-cyan-500"
                      : "bg-gray-200"
                  )}
                />
              ))}
            </div>
          </div>
        )

      case 'matrix':
        const matrixQuestion = question as MatrixQuestion
        return (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className="text-left p-2"></th>
                    {matrixQuestion.columns.map((col) => (
                      <th key={col.id} className="text-center p-2 text-sm font-medium">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixQuestion.rows.map((row, rowIndex) => (
                    <motion.tr
                      key={row.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: rowIndex * 0.05 }}
                      className="border-t"
                    >
                      <td className="p-3 font-medium">{row.label}</td>
                      {matrixQuestion.columns.map((col) => (
                        <td key={col.id} className="text-center p-2">
                          {matrixQuestion.allowMultiplePerRow ? (
                            <Checkbox
                              checked={
                                localValue?.[row.id]?.includes(col.id) || false
                              }
                              onCheckedChange={(checked) => {
                                const current = localValue || {}
                                const rowValues = current[row.id] || []
                                if (checked) {
                                  handleValueChange({
                                    ...current,
                                    [row.id]: [...rowValues, col.id]
                                  })
                                } else {
                                  handleValueChange({
                                    ...current,
                                    [row.id]: rowValues.filter((v: string) => v !== col.id)
                                  })
                                }
                              }}
                            />
                          ) : (
                            <RadioGroup
                              value={localValue?.[row.id] || ""}
                              onValueChange={(value) => {
                                handleValueChange({
                                  ...localValue,
                                  [row.id]: value
                                })
                              }}
                            >
                              <RadioGroupItem value={col.id} />
                            </RadioGroup>
                          )}
                        </td>
                      ))}
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )

      case 'ranking':
        return (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 mb-4">
              Drag to reorder items by priority (highest to lowest)
            </p>
            {question.options?.map((option, index) => (
              <motion.div
                key={option.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center space-x-3"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-medium">
                  {index + 1}
                </div>
                <Card className="flex-1 cursor-move">
                  <CardContent className="p-3">
                    <p className="font-medium">{option.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )

      case 'text':
      default:
        return (
          <div className="space-y-2">
            <Textarea
              value={localValue || ""}
              onChange={(e) => handleValueChange(e.target.value)}
              placeholder="Share your thoughts..."
              className="min-h-[120px] resize-none"
              maxLength={question.validation?.maxLength}
            />
            {question.validation?.maxLength && (
              <div className="text-xs text-gray-500 text-right">
                {(localValue || "").length} / {question.validation.maxLength}
              </div>
            )}
          </div>
        )
    }
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={question.id}
        initial={{ opacity: 0, x: animateIn ? 20 : -20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: animateIn ? -20 : 20 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        {/* Progress Indicator */}
        {sessionProgress && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">
                Question {sessionProgress.current} of {sessionProgress.total}
              </span>
              <span className="text-gray-600">
                {Math.round((sessionProgress.current / sessionProgress.total) * 100)}% Complete
              </span>
            </div>
            <Progress 
              value={(sessionProgress.current / sessionProgress.total) * 100} 
              className="h-2"
            />
          </div>
        )}

        {/* Question Header */}
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                {question.metadata?.aiGenerated && (
                  <Badge variant="secondary" className="text-xs">
                    <Sparkles className="w-3 h-3 mr-1" />
                    AI Generated
                  </Badge>
                )}
                {question.category && (
                  <Badge variant="outline" className="text-xs">
                    {question.category}
                  </Badge>
                )}
              </div>
              <h2 className="text-xl font-semibold text-balance leading-tight">
                {question.text}
              </h2>
            </div>
            {showEducation && (
              <EducationalTooltip
                context={question.context}
                trigger="click"
                variant="detailed"
                iconSize="md"
              />
            )}
          </div>
        </div>

        {/* AI Context Banner */}
        {question.metadata?.aiGenerated && question.metadata.confidence && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Alert className="border-blue-200 bg-blue-50/50">
              <Brain className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-sm">
                <span className="font-medium">AI Insight:</span> This question was generated based on your previous responses 
                with {Math.round(question.metadata.confidence * 100)}% confidence.
              </AlertDescription>
            </Alert>
          </motion.div>
        )}

        {/* Question Input */}
        <div className="space-y-4">
          {renderQuestionInput()}
        </div>

        {/* Validation Errors */}
        {errors.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <ul className="list-disc list-inside">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Confidence Slider */}
        {showConfidence && onConfidenceChange && (
          <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
            <Label className="text-sm font-medium">
              How confident are you in this answer?
            </Label>
            <div className="flex items-center space-x-4">
              <Slider
                value={[confidence * 100]}
                onValueChange={(value) => onConfidenceChange(value[0] / 100)}
                min={0}
                max={100}
                step={10}
                className="flex-1"
              />
              <Badge variant="secondary" className="min-w-[50px] text-center">
                {Math.round(confidence * 100)}%
              </Badge>
            </div>
          </div>
        )}

        {/* Stakeholder Perspectives */}
        {question.context.stakeholderImpact && (
          <Card className="border-dashed border-gray-300 bg-gray-50/50">
            <CardContent className="p-4">
              <div className="flex items-start space-x-3">
                <Users className="w-5 h-5 text-gray-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-1">
                    Consider Different Perspectives
                  </h4>
                  <p className="text-sm text-gray-600">
                    {question.context.stakeholderImpact}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-4">
          <div className="flex items-center space-x-2">
            {canGoBack && onPrevious && (
              <Button
                variant="outline"
                onClick={onPrevious}
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </Button>
            )}
          </div>

          <Button
            onClick={handleNext}
            disabled={isLoading || (!localValue && question.validation?.required)}
            className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white flex items-center space-x-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </div>

        {/* Gamification Elements */}
        {question.metadata?.followUpQuestions && question.metadata.followUpQuestions.length > 0 && (
          <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <Zap className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-900">
                Great progress! Next up:
              </span>
            </div>
            <ul className="space-y-1">
              {question.metadata.followUpQuestions.slice(0, 2).map((q, i) => (
                <li key={i} className="text-sm text-purple-700 flex items-center space-x-2">
                  <Target className="w-3 h-3" />
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  )
}