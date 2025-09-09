"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, FileText, CheckCircle2, Brain, Loader2 } from "lucide-react"
import { usePlaybookStore } from "../hooks/usePlaybookStore"
import type { AIGenerationProgress } from "../services/ai-playbook-generator"
import { useSession } from "next-auth/react"
import { useState, useEffect } from "react"
import type { UserProfile } from "@prisma/client"
import type { GeneratedPlaybook } from "../types"

export function PlaybookPreview() {
  const { answers } = usePlaybookStore()
  const { data: session } = useSession()
  const [playbook, setPlaybook] = useState<GeneratedPlaybook | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState<AIGenerationProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)

  const answeredQuestions = Object.keys(answers).length
  const progress = Math.min((answeredQuestions / 10) * 100, 100)
  const estimatedReadTime = playbook ? Math.max(1, Math.ceil(playbook.sections.length * 2)) : 5

  // Fetch user profile for AI generation context
  useEffect(() => {
    if (session?.user?.id) {
      fetch('/api/user/profile')
        .then(res => res.json())
        .then(data => setUserProfile(data.data)) // Fix: use data.data not data.profile
        .catch(console.error)
    }
  }, [session?.user?.id])

  // Generate playbook with AI when answers change
  useEffect(() => {
    if (answeredQuestions > 0 && !isGenerating) {
      generatePlaybookWithAI()
    }
  }, [answers]) // Fix: Remove userProfile dependency to avoid blocking AI generation

  const generatePlaybookWithAI = async () => {
    if (isGenerating) return
    
    console.log('🚀 Starting AI playbook generation with answers:', Object.keys(answers))
    setIsGenerating(true)
    setError(null)
    setGenerationProgress(null)
    
    try {
      console.log('📝 Calling server-side AI generation API...')
      
      const response = await fetch('/api/playbook/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include cookies for authentication
        body: JSON.stringify({
          answers,
          userProfile: userProfile || undefined
        })
      })
      
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`)
      }
      
      const data = await response.json()
      
      if (!data.success) {
        throw new Error(data.error || 'AI generation failed')
      }
      
      console.log('✅ AI playbook generated successfully:', data.playbook.title)
      setPlaybook(data.playbook)
    } catch (err) {
      console.error('AI generation failed:', err)
      setError('Failed to generate AI content. Using enhanced template.')
      
      // Fallback to basic structure
      setPlaybook({
        title: `AI Implementation Playbook for ${userProfile?.industry || 'Your Organization'}`,
        sections: [{
          title: "Getting Started",
          content: "Your personalized playbook is being prepared. Please ensure you're connected to the internet for AI-powered content generation.",
          subsections: []
        }],
        metadata: {
          organizationType: userProfile?.industry || 'Organization',
          primaryConcern: 'AI Implementation',
          generatedAt: new Date()
        }
      })
    } finally {
      setIsGenerating(false)
      setGenerationProgress(null)
    }
  }

  // Show loading state if no playbook yet
  if (!playbook && answeredQuestions === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="p-6 text-center">
          <Brain className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Ready for AI Generation</h3>
          <p className="text-sm text-muted-foreground">
            Answer the questionnaire to generate your personalized AI implementation playbook.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto space-y-6">
      {/* Header */}
      <div className="sticky top-0 bg-background/95 backdrop-blur-sm pb-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">{playbook?.title || 'Generating Playbook...'}</h2>
          <div className="flex items-center gap-2">
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-primary font-medium">AI Generating...</span>
              </>
            ) : (
              <>
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">~{estimatedReadTime} min read</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Badge variant="secondary" className="text-xs">
            {Math.round(progress)}% Complete
          </Badge>
          {playbook && (
            <Badge variant="outline" className="text-xs">
              {playbook.sections.length} Sections
            </Badge>
          )}
          {playbook?.metadata?.generatedWith === 'claude-ai' && (
            <Badge variant="default" className="text-xs bg-primary/10 text-primary border-primary/20">
              <Brain className="w-3 h-3 mr-1" />
              AI Generated
            </Badge>
          )}
          {error && (
            <Badge variant="destructive" className="text-xs">
              Fallback Mode
            </Badge>
          )}
        </div>

        {/* AI Generation Progress */}
        {isGenerating && generationProgress && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Generating: {generationProgress.currentSection}
              </span>
              <span className="text-muted-foreground">
                {generationProgress.completedSections}/{generationProgress.totalSections}
              </span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-500"
                style={{ 
                  width: `${(generationProgress.completedSections / generationProgress.totalSections) * 100}%` 
                }}
              />
            </div>
            <div className="text-xs text-muted-foreground text-center">
              Estimated time remaining: ~{Math.ceil(generationProgress.estimatedTimeRemaining / 60)} minutes
            </div>
          </div>
        )}
      </div>

      {/* Table of Contents */}
      {playbook && playbook.sections.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Table of Contents
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {playbook.sections.map((section, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-2 text-sm"
              >
                <CheckCircle2 className="w-3 h-3 text-accent" />
                <span className="text-foreground">{section.title}</span>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Content Sections */}
      <div className="space-y-6">
        <AnimatePresence>
          {playbook?.sections.map((section, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.2 }}
              layout
            >
              <Card className="border-accent/30">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-accent" />
                    <CardTitle className="text-base">{section.title}</CardTitle>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {section.content}
                  </div>

                  {section.subsections && section.subsections.length > 0 && (
                    <div className="space-y-3 mt-4">
                      {section.subsections.map((subsection, subIndex) => (
                        <div key={subIndex} className="border-l-2 border-accent/20 pl-4">
                          <h4 className="font-medium text-sm mb-1">{subsection.title}</h4>
                          <p className="text-xs text-muted-foreground">{subsection.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Completion Message */}
      {progress >= 90 && playbook && !isGenerating && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-8"
        >
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="p-6">
              <CheckCircle2 className="w-8 h-8 text-accent mx-auto mb-3" />
              <h3 className="font-semibold text-accent mb-2">
                {playbook.metadata?.generatedWith === 'claude-ai' ? 'AI Playbook Complete!' : 'Playbook Nearly Complete!'}
              </h3>
              <p className="text-sm text-muted-foreground">
                {playbook.metadata?.generatedWith === 'claude-ai' 
                  ? 'Your personalized AI implementation playbook has been generated using advanced AI analysis of your responses.'
                  : 'Answer the remaining questions to finalize your comprehensive AI implementation playbook.'
                }
              </p>
              {userProfile && (
                <div className="mt-3 text-xs text-muted-foreground">
                  Customized for {userProfile.industry || 'your industry'} • 
                  {userProfile.organizationSize || 'your organization size'} • 
                  Tech Level {userProfile.techComfortLevel || 5}/10
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Error Message */}
      {error && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <Brain className="w-4 h-4" />
              <span>AI Generation Issue: {error}</span>
            </div>
            <button 
              onClick={generatePlaybookWithAI}
              className="mt-2 text-xs text-primary hover:underline"
              disabled={isGenerating}
            >
              Try AI Generation Again
            </button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}