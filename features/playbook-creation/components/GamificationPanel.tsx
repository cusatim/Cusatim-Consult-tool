"use client"

import React, { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Trophy, 
  Star, 
  Zap, 
  Target, 
  TrendingUp,
  Award,
  Gift,
  Flame,
  Medal,
  Crown,
  Shield,
  Heart,
  Sparkles,
  ChevronUp,
  Users,
  CheckCircle2,
  Circle
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import confetti from 'canvas-confetti'
import type { GamificationState, Badge as BadgeType, Achievement, ProgressMetrics } from "../types/enhanced"

interface GamificationPanelProps {
  state: GamificationState
  metrics: ProgressMetrics
  onBadgeClick?: (badge: BadgeType) => void
  className?: string
  variant?: 'compact' | 'expanded'
}

const levelThresholds = [
  { level: 1, points: 0, title: "Novice Explorer" },
  { level: 2, points: 100, title: "Knowledge Seeker" },
  { level: 3, points: 250, title: "Strategic Thinker" },
  { level: 4, points: 500, title: "Playbook Architect" },
  { level: 5, points: 1000, title: "Transformation Leader" }
]

const badgeIcons: Record<string, any> = {
  'first-question': Star,
  'quick-learner': Zap,
  'deep-thinker': Trophy,
  'stakeholder-champion': Users,
  'data-driven': Target,
  'innovation-leader': Sparkles,
  'completion-master': Crown,
  'streak-keeper': Flame
}

export function GamificationPanel({
  state,
  metrics,
  onBadgeClick,
  className,
  variant = 'compact'
}: GamificationPanelProps) {
  const [showLevelUp, setShowLevelUp] = useState(false)
  const [previousLevel, setPreviousLevel] = useState(state.level)
  const [expandedSection, setExpandedSection] = useState<string | null>(null)

  const currentLevelInfo = levelThresholds[state.level - 1] || levelThresholds[0]
  const nextLevelInfo = levelThresholds[state.level] || levelThresholds[levelThresholds.length - 1]
  const progressToNextLevel = ((state.points - currentLevelInfo.points) / 
    (nextLevelInfo.points - currentLevelInfo.points)) * 100

  useEffect(() => {
    if (state.level > previousLevel) {
      setShowLevelUp(true)
      triggerCelebration()
      setTimeout(() => setShowLevelUp(false), 3000)
      setPreviousLevel(state.level)
    }
  }, [state.level, previousLevel])

  const triggerCelebration = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#3B82F6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444']
    })
  }

  if (variant === 'compact') {
    return (
      <Card className={cn("border-0 shadow-lg", className)}>
        <CardContent className="p-4">
          <div className="space-y-4">
            {/* Level & Points */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Level {state.level}</p>
                  <p className="text-xs text-gray-500">{currentLevelInfo.title}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{state.points}</p>
                <p className="text-xs text-gray-500">points</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Progress to Level {state.level + 1}</span>
                <span>{Math.round(progressToNextLevel)}%</span>
              </div>
              <Progress value={progressToNextLevel} className="h-2" />
            </div>

            {/* Streak & Confidence */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center space-x-2 p-2 bg-orange-50 rounded-lg">
                <Flame className="w-4 h-4 text-orange-500" />
                <div>
                  <p className="text-xs text-gray-600">Streak</p>
                  <p className="text-sm font-bold text-gray-900">{state.streakDays} days</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 p-2 bg-blue-50 rounded-lg">
                <Target className="w-4 h-4 text-blue-500" />
                <div>
                  <p className="text-xs text-gray-600">Confidence</p>
                  <p className="text-sm font-bold text-gray-900">{Math.round(state.confidenceScore * 100)}%</p>
                </div>
              </div>
            </div>

            {/* Recent Badges */}
            {state.badges.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-600">Recent Badges</p>
                <div className="flex space-x-2">
                  {state.badges.slice(0, 4).map((badge) => (
                    <TooltipProvider key={badge.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => onBadgeClick?.(badge)}
                            className={cn(
                              "w-10 h-10 rounded-lg flex items-center justify-center",
                              badge.rarity === 'legendary' ? 'bg-gradient-to-br from-yellow-400 to-orange-500' :
                              badge.rarity === 'epic' ? 'bg-gradient-to-br from-purple-500 to-pink-500' :
                              badge.rarity === 'rare' ? 'bg-gradient-to-br from-blue-500 to-cyan-500' :
                              'bg-gradient-to-br from-gray-400 to-gray-500'
                            )}
                          >
                            {badgeIcons[badge.id] ? (
                              React.createElement(badgeIcons[badge.id], { className: "w-5 h-5 text-white" })
                            ) : (
                              <Star className="w-5 h-5 text-white" />
                            )}
                          </motion.button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="space-y-1">
                            <p className="font-medium">{badge.name}</p>
                            <p className="text-xs text-gray-600">{badge.description}</p>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                  {state.badges.length > 4 && (
                    <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                      <span className="text-xs font-medium text-gray-600">+{state.badges.length - 4}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t">
              <div className="text-center">
                <p className="text-lg font-bold text-gray-900">{metrics.questionsAnswered}</p>
                <p className="text-xs text-gray-500">Answered</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-gray-900">
                  {Math.round((metrics.sectionsCompleted / metrics.totalSections) * 100)}%
                </p>
                <p className="text-xs text-gray-500">Complete</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-gray-900">
                  {Math.round(metrics.completionVelocity * 10) / 10}
                </p>
                <p className="text-xs text-gray-500">Q/min</p>
              </div>
            </div>
          </div>
        </CardContent>

        {/* Level Up Animation */}
        <AnimatePresence>
          {showLevelUp && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute inset-0 flex items-center justify-center bg-white/95 rounded-lg"
            >
              <div className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200 }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center mx-auto mb-3"
                >
                  <Trophy className="w-10 h-10 text-white" />
                </motion.div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">Level Up!</h3>
                <p className="text-sm text-gray-600">You're now a {currentLevelInfo.title}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    )
  }

  // Expanded variant
  return (
    <Card className={cn("border-0 shadow-xl", className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Your Progress</span>
          <Badge variant="secondary" className="text-xs">
            <Sparkles className="w-3 h-3 mr-1" />
            {state.points} points
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Detailed level progress */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Level {state.level}: {currentLevelInfo.title}</p>
                <p className="text-sm text-gray-500">{nextLevelInfo.points - state.points} points to next level</p>
              </div>
            </div>
          </div>
          <Progress value={progressToNextLevel} className="h-3" />
        </div>

        {/* Achievements */}
        <div className="space-y-3">
          <button
            onClick={() => setExpandedSection(expandedSection === 'achievements' ? null : 'achievements')}
            className="flex items-center justify-between w-full text-left"
          >
            <h4 className="font-medium text-gray-900">Achievements</h4>
            <ChevronUp className={cn(
              "w-4 h-4 transition-transform",
              expandedSection === 'achievements' ? '' : 'rotate-180'
            )} />
          </button>
          
          <AnimatePresence>
            {expandedSection === 'achievements' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-2 overflow-hidden"
              >
                {state.achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className={cn(
                      "p-3 rounded-lg border",
                      achievement.completed ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        {achievement.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                        ) : (
                          <Circle className="w-4 h-4 text-gray-400" />
                        )}
                        <span className={cn(
                          "font-medium",
                          achievement.completed ? "text-gray-900" : "text-gray-600"
                        )}>
                          {achievement.title}
                        </span>
                      </div>
                      {achievement.reward && (
                        <Badge variant="secondary" className="text-xs">
                          +{achievement.reward.points} pts
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{achievement.description}</p>
                    <Progress 
                      value={(achievement.progress / achievement.total) * 100} 
                      className="h-1.5"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {achievement.progress} / {achievement.total}
                    </p>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* All Badges */}
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">Badge Collection</h4>
          <div className="grid grid-cols-6 gap-2">
            {state.badges.map((badge) => (
              <TooltipProvider key={badge.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onBadgeClick?.(badge)}
                      className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center relative",
                        badge.rarity === 'legendary' ? 'bg-gradient-to-br from-yellow-400 to-orange-500' :
                        badge.rarity === 'epic' ? 'bg-gradient-to-br from-purple-500 to-pink-500' :
                        badge.rarity === 'rare' ? 'bg-gradient-to-br from-blue-500 to-cyan-500' :
                        'bg-gradient-to-br from-gray-400 to-gray-500'
                      )}
                    >
                      {badgeIcons[badge.id] ? (
                        React.createElement(badgeIcons[badge.id], { className: "w-6 h-6 text-white" })
                      ) : (
                        <Star className="w-6 h-6 text-white" />
                      )}
                      {badge.earnedAt && (
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                      )}
                    </motion.button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="space-y-1">
                      <p className="font-medium">{badge.name}</p>
                      <p className="text-xs text-gray-600">{badge.description}</p>
                      {badge.earnedAt && (
                        <p className="text-xs text-gray-500">
                          Earned: {new Date(badge.earnedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </div>
        </div>

        {/* Detailed Stats */}
        <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm text-gray-600 mb-1">Questions Answered</p>
            <p className="text-2xl font-bold text-gray-900">{metrics.questionsAnswered}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Avg. Confidence</p>
            <p className="text-2xl font-bold text-gray-900">
              {Math.round(metrics.averageConfidence * 100)}%
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Time Invested</p>
            <p className="text-2xl font-bold text-gray-900">
              {Math.round(metrics.timeSpent / 60)} min
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Completion Rate</p>
            <p className="text-2xl font-bold text-gray-900">
              {Math.round((metrics.sectionsCompleted / metrics.totalSections) * 100)}%
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Standalone celebration component
export function CelebrationModal({ 
  achievement,
  onClose 
}: { 
  achievement: Achievement
  onClose: () => void 
}) {
  useEffect(() => {
    triggerCelebration()
  }, [])

  const triggerCelebration = () => {
    const duration = 3000
    const animationEnd = Date.now() + duration
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 }

    const randomInRange = (min: number, max: number) => {
      return Math.random() * (max - min) + min
    }

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now()

      if (timeLeft <= 0) {
        return clearInterval(interval)
      }

      const particleCount = 50 * (timeLeft / duration)
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      })
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      })
    }, 250)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200 }}
        className="bg-white rounded-2xl p-8 max-w-md w-full text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="w-24 h-24 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center mx-auto mb-6"
        >
          <Trophy className="w-12 h-12 text-white" />
        </motion.div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Achievement Unlocked!</h2>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">{achievement.title}</h3>
        <p className="text-gray-600 mb-6">{achievement.description}</p>
        
        {achievement.reward && (
          <div className="flex items-center justify-center space-x-4 mb-6">
            <Badge variant="secondary" className="text-lg px-4 py-2">
              <Gift className="w-4 h-4 mr-2" />
              +{achievement.reward.points} points
            </Badge>
          </div>
        )}
        
        <Button
          onClick={onClose}
          className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white"
        >
          Awesome!
        </Button>
      </motion.div>
    </motion.div>
  )
}