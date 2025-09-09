"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { ArrowRight } from "lucide-react"
import { usePlaybookStore } from "../hooks/usePlaybookStore"
import { questionsData } from "../data/questions"

export function QuestionForm() {
  const {
    currentQuestionId,
    answers,
    setAnswer,
    setCurrentQuestion,
    getNextQuestionId,
    isComplete,
    markPlaybookComplete,
  } = usePlaybookStore()

  const [showTooltip, setShowTooltip] = useState(false)

  const currentQuestion = questionsData.find((q) => q.id === currentQuestionId)
  if (!currentQuestion) return null

  const currentAnswer = answers[currentQuestionId]
  const hasAnswer = currentAnswer && currentAnswer.value !== undefined && currentAnswer.value !== ""

  const handleAnswerChange = (value: any) => {
    setAnswer(currentQuestionId!, value)
  }

  const handleNext = () => {
    if (isComplete()) {
      markPlaybookComplete()
      return
    }

    const nextQuestionId = getNextQuestionId()
    if (nextQuestionId) {
      setCurrentQuestion(nextQuestionId)
    } else {
      markPlaybookComplete()
    }
  }

  const renderQuestionInput = () => {
    switch (currentQuestion.type) {
      case "single-choice":
        return (
          <RadioGroup
            value={(currentAnswer?.value as string) || ""}
            onValueChange={handleAnswerChange}
            className="space-y-3"
          >
            {currentQuestion.options?.map((option, index) => (
              <motion.div
                key={option}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <RadioGroupItem value={option} id={option} />
                <Label htmlFor={option} className="flex-1 cursor-pointer">
                  {option}
                </Label>
              </motion.div>
            ))}
          </RadioGroup>
        )

      case "multi-select":
        return (
          <div className="space-y-3">
            {currentQuestion.options?.map((option, index) => (
              <motion.div
                key={option}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <Checkbox
                  id={option}
                  checked={(currentAnswer?.value as string[])?.includes(option) || false}
                  onCheckedChange={(checked) => {
                    const current = (currentAnswer?.value as string[]) || []
                    if (checked) {
                      handleAnswerChange([...current, option])
                    } else {
                      handleAnswerChange(current.filter((item: string) => item !== option))
                    }
                  }}
                />
                <Label htmlFor={option} className="flex-1 cursor-pointer">
                  {option}
                </Label>
              </motion.div>
            ))}
          </div>
        )

      case "scale":
        return (
          <div className="space-y-4">
            <div className="px-3">
              <Slider
                value={[(currentAnswer?.value as number) || currentQuestion.scaleMin || 1]}
                onValueChange={(value) => handleAnswerChange(value[0])}
                max={currentQuestion.scaleMax || 10}
                min={currentQuestion.scaleMin || 1}
                step={1}
                className="w-full"
              />
            </div>
            <div className="flex justify-between text-sm text-muted-foreground px-3">
              <span>{currentQuestion.scaleLabels?.min || "Low"}</span>
              <Badge variant="secondary">{currentAnswer?.value || currentQuestion.scaleMin || 1}</Badge>
              <span>{currentQuestion.scaleLabels?.max || "High"}</span>
            </div>
          </div>
        )

      case "text":
        return (
          <Input
            value={(currentAnswer?.value as string) || ""}
            onChange={(e) => handleAnswerChange(e.target.value)}
            placeholder="Enter your answer..."
            className="w-full"
          />
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Question Header */}
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <h2 className="text-xl font-semibold text-balance leading-tight flex-1">{currentQuestion.title}</h2>
        </div>

        {currentQuestion.description && (
          <p className="text-muted-foreground text-sm leading-relaxed">{currentQuestion.description}</p>
        )}
      </div>

      {/* Question Input */}
      <div className="space-y-4">{renderQuestionInput()}</div>

      {/* Next Button */}
      <div className="flex justify-end pt-4">
        <Button
          onClick={handleNext}
          disabled={!hasAnswer}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
        >
          {isComplete() ? "Complete Playbook" : "Next Question"}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}
