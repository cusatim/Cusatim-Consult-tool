"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  HelpCircle, 
  Info, 
  Lightbulb, 
  Users, 
  TrendingUp,
  AlertTriangle,
  BookOpen,
  PlayCircle,
  X,
  ChevronRight
} from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { QuestionContext, TooltipContent as TooltipContentType } from "../types/enhanced"

interface EducationalTooltipProps {
  context: QuestionContext
  className?: string
  trigger?: 'hover' | 'click'
  position?: 'top' | 'bottom' | 'left' | 'right'
  showIcon?: boolean
  iconSize?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'detailed'
}

const iconSizes = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6'
}

export function EducationalTooltip({
  context,
  className,
  trigger = 'hover',
  position = 'top',
  showIcon = true,
  iconSize = 'sm',
  variant = 'default'
}: EducationalTooltipProps) {
  const [isOpen, setIsOpen] = useState(false)

  const tooltipContent: TooltipContentType = {
    title: "Why this matters",
    description: context.whyMatters,
    example: context.examples?.[0],
    relatedQuestions: []
  }

  const Icon = HelpCircle

  if (trigger === 'hover' && variant === 'default') {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              className={cn(
                "inline-flex items-center justify-center rounded-full text-gray-500 hover:text-gray-700 transition-colors",
                className
              )}
            >
              {showIcon && <Icon className={iconSizes[iconSize]} />}
            </button>
          </TooltipTrigger>
          <TooltipContent side={position} className="max-w-sm">
            <div className="space-y-2">
              <p className="font-medium">{tooltipContent.title}</p>
              <p className="text-sm text-gray-600">{tooltipContent.description}</p>
              {tooltipContent.example && (
                <>
                  <Separator className="my-2" />
                  <div className="text-sm">
                    <span className="font-medium">Example: </span>
                    <span className="text-gray-600">{tooltipContent.example}</span>
                  </div>
                </>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "inline-flex items-center justify-center rounded-full text-gray-500 hover:text-gray-700 transition-colors",
            isOpen && "text-blue-600",
            className
          )}
        >
          {showIcon && <Icon className={iconSizes[iconSize]} />}
        </button>
      </PopoverTrigger>
      <PopoverContent side={position} className="w-96 p-0">
        <DetailedTooltipContent context={context} onClose={() => setIsOpen(false)} />
      </PopoverContent>
    </Popover>
  )
}

interface DetailedTooltipContentProps {
  context: QuestionContext
  onClose: () => void
}

function DetailedTooltipContent({ context, onClose }: DetailedTooltipContentProps) {
  const [activeTab, setActiveTab] = useState<'why' | 'stakeholders' | 'best-practices'>('why')

  const tabs = [
    { id: 'why', label: 'Why It Matters', icon: Lightbulb },
    { id: 'stakeholders', label: 'Stakeholder Impact', icon: Users },
    { id: 'best-practices', label: 'Best Practices', icon: TrendingUp }
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-50 to-cyan-50">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
            <Info className="w-4 h-4 text-white" />
          </div>
          <h3 className="font-semibold text-gray-900">Context & Guidance</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          className="h-6 w-6 p-0"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex border-b">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex-1 flex items-center justify-center space-x-2 px-3 py-2 text-sm font-medium transition-colors",
              activeTab === tab.id
                ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
            )}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4">
        <AnimatePresence mode="wait">
          {activeTab === 'why' && (
            <motion.div
              key="why"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Lightbulb className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Why This Matters</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {context.whyMatters}
                  </p>
                </div>
              </div>

              {context.examples && context.examples.length > 0 && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <h5 className="font-medium text-gray-900 mb-2 flex items-center">
                    <BookOpen className="w-4 h-4 mr-2" />
                    Real-World Example
                  </h5>
                  <p className="text-sm text-gray-600">
                    {context.examples[0]}
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'stakeholders' && (
            <motion.div
              key="stakeholders"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Users className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Stakeholder Impact</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {context.stakeholderImpact}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex items-center space-x-2">
                  <Badge variant="outline" className="text-xs">
                    Leadership
                  </Badge>
                  <span className="text-xs text-gray-600">Clear strategic alignment</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="outline" className="text-xs">
                    Teams
                  </Badge>
                  <span className="text-xs text-gray-600">Better collaboration</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="outline" className="text-xs">
                    Customers
                  </Badge>
                  <span className="text-xs text-gray-600">Improved experience</span>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'best-practices' && (
            <motion.div
              key="best-practices"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-3"
            >
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <TrendingUp className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Best Practices</h4>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {context.bestPractice}
                  </p>
                </div>
              </div>

              {context.commonPitfalls && context.commonPitfalls.length > 0 && (
                <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <h5 className="font-medium text-orange-900 mb-2 flex items-center">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    Common Pitfalls to Avoid
                  </h5>
                  <ul className="space-y-1">
                    {context.commonPitfalls.map((pitfall, index) => (
                      <li key={index} className="text-sm text-orange-800 flex items-start">
                        <ChevronRight className="w-3 h-3 mr-1 mt-0.5 flex-shrink-0" />
                        <span>{pitfall}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 bg-gray-50 border-t">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <PlayCircle className="w-3 h-3" />
            <span>Click tabs to explore more</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-xs"
          >
            Got it
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

// Simplified version for inline help
export function InlineHelp({ 
  text, 
  className 
}: { 
  text: string
  className?: string 
}) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={cn(
            "inline-flex items-center justify-center w-4 h-4 rounded-full bg-gray-200 text-gray-600 text-xs cursor-help",
            className
          )}>
            ?
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-sm max-w-xs">{text}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}