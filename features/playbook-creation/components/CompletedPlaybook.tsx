"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  ArrowLeft,
  Download,
  Copy,
  FileText,
  CheckCircle,
  Calendar,
  Building,
  Target,
  Shield,
  Users,
  TrendingUp,
  Settings,
  RotateCcw,
  Save,
  Sparkles,
  Brain,
  Loader2,
  Zap,
} from "lucide-react"
import { usePlaybookStore } from "../hooks/usePlaybookStore"
import { PlaybookApi } from "../api/PlaybookApi"
import { DocumentApi } from "../../document-management/api/DocumentApi"
import { ExportButton } from "../../export/components/export-button"
import type { GeneratedPlaybook } from "../types"
import type { UserProfile } from "../types/enhanced"

interface CompletedPlaybookProps {
  onBack?: () => void
  onStartOver?: () => void
  userProfile?: UserProfile | null
}

export function CompletedPlaybook({ onBack, onStartOver, userProfile }: CompletedPlaybookProps) {
  const { answers } = usePlaybookStore()
  const [copiedSection, setCopiedSection] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [isGenerating, setIsGenerating] = useState(true)
  const [generationProgress, setGenerationProgress] = useState(0)
  const [currentSection, setCurrentSection] = useState("Preparing...")
  const [playbook, setPlaybook] = useState<GeneratedPlaybook | null>(null)
  const [generationError, setGenerationError] = useState<string | null>(null)

  // Generate playbook on mount
  useEffect(() => {
    const generatePlaybookWithProgress = async () => {
      try {
        setIsGenerating(true)
        setGenerationError(null)
        
        const generatedPlaybook = await PlaybookApi.generatePlaybook(answers, {
          userProfile,
          useAI: true,
          onProgress: (progress) => {
            setCurrentSection(progress.currentSection)
            const progressPercent = Math.round((progress.completedSections / progress.totalSections) * 100)
            setGenerationProgress(progressPercent)
          }
        })
        
        setPlaybook(generatedPlaybook)
        setGenerationProgress(100)
        setCurrentSection("Complete!")
        
        // Brief delay to show completion
        setTimeout(() => {
          setIsGenerating(false)
        }, 1000)
        
      } catch (error) {
        console.error('Failed to generate AI playbook:', error)
        setGenerationError(error instanceof Error ? error.message : 'AI generation failed')
        
        // Fallback to static generation
        try {
          const fallbackPlaybook = await PlaybookApi.generatePlaybook(answers, { useAI: false })
          setPlaybook(fallbackPlaybook)
          setIsGenerating(false)
        } catch (fallbackError) {
          console.error('Static generation also failed:', fallbackError)
          setGenerationError('Both AI and static generation failed. Please try again.')
          setIsGenerating(false)
        }
      }
    }

    generatePlaybookWithProgress()
  }, [answers, userProfile])

  const createdDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  const getSectionIcon = (title: string) => {
    if (title.toLowerCase().includes("executive")) return <FileText className="w-5 h-5" />
    if (title.toLowerCase().includes("security") || title.toLowerCase().includes("governance"))
      return <Shield className="w-5 h-5" />
    if (title.toLowerCase().includes("compliance")) return <CheckCircle className="w-5 h-5" />
    if (title.toLowerCase().includes("implementation")) return <Settings className="w-5 h-5" />
    if (title.toLowerCase().includes("ethics")) return <Target className="w-5 h-5" />
    if (title.toLowerCase().includes("training") || title.toLowerCase().includes("change"))
      return <Users className="w-5 h-5" />
    if (title.toLowerCase().includes("metrics") || title.toLowerCase().includes("success"))
      return <TrendingUp className="w-5 h-5" />
    return <FileText className="w-5 h-5" />
  }

  const copyToClipboard = async (text: string, sectionId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedSection(sectionId)
      setTimeout(() => setCopiedSection(null), 2000)
    } catch (err) {
      console.error("Failed to copy text: ", err)
    }
  }

  const generateMarkdown = () => {
    if (!playbook) return ""
    
    let markdown = `# ${playbook.title}\n\n`
    markdown += `**Created:** ${createdDate}\n`
    markdown += `**Organization Type:** ${playbook.metadata.organizationType}\n`
    markdown += `**Primary Focus:** ${playbook.metadata.primaryConcern}\n\n`

    playbook.sections.forEach((section) => {
      markdown += `## ${section.title}\n\n`
      markdown += `${section.content}\n\n`

      if (section.subsections) {
        section.subsections.forEach((subsection) => {
          markdown += `### ${subsection.title}\n\n`
          markdown += `${subsection.content}\n\n`
        })
      }
    })

    return markdown
  }

  const handleExport = async () => {
    if (!playbook) return
    
    setIsExporting(true)
    try {
      const blob = await PlaybookApi.exportPlaybook(playbook, "markdown")
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `ai-implementation-playbook-${new Date().toISOString().split("T")[0]}.md`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Export failed:", error)
    } finally {
      setIsExporting(false)
    }
  }

  const handleSaveToDashboard = async () => {
    if (!playbook) return
    
    setIsSaving(true)
    try {
      const playbookContent = generateMarkdown()

      await DocumentApi.saveDocument({
        title: playbook.title,
        type: "playbook",
        status: "approved",
        createdBy: "Current User",
        collaborators: [],
        tags: ["AI", "Implementation", playbook.metadata.organizationType],
        description: `AI Implementation Playbook for ${playbook.metadata.organizationType}`,
        content: playbookContent,
      })

      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (error) {
      console.error("Failed to save playbook:", error)
    } finally {
      setIsSaving(false)
    }
  }

  // Show AI generation progress screen
  if (isGenerating) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl mx-auto text-center"
        >
          <Card className="p-8">
            <CardContent className="space-y-6">
              <div className="flex items-center justify-center mb-6">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mb-4"
                >
                  <Brain className="w-8 h-8 text-white" />
                </motion.div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  <h1 className="text-2xl font-bold text-gray-900">Generating Your AI Playbook</h1>
                </div>
                
                <p className="text-gray-600 text-lg mb-6">
                  Our advanced AI is crafting a personalized strategic playbook based on your responses
                </p>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700">Progress</span>
                    <span className="text-gray-600">{generationProgress}%</span>
                  </div>
                  <Progress value={generationProgress} className="h-3" />
                  
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <Zap className="w-4 h-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">{currentSection}</span>
                  </div>
                </div>
              </div>
              
              {generationError && (
                <Alert variant="destructive" className="mt-4">
                  <AlertDescription>
                    {generationError}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  // Show error if playbook failed to generate
  if (!playbook) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <AlertDescription className="mb-4">
              Failed to generate playbook. Please try again.
            </AlertDescription>
            {onStartOver && (
              <Button onClick={onStartOver} className="w-full">
                Try Again
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {onBack && (
                <Button variant="ghost" size="sm" onClick={onBack} className="flex items-center gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  Back to Dashboard
                </Button>
              )}
              <div className="flex items-center gap-2">
                <CheckCircle className="w-6 h-6 text-emerald-600" />
                {userProfile && (
                  <Badge variant="secondary" className="text-xs">
                    <Sparkles className="w-3 h-3 mr-1" />
                    AI Generated
                  </Badge>
                )}
              </div>
              <div>
                <h1 className="text-xl font-semibold">{playbook.title}</h1>
                <p className="text-sm text-muted-foreground">
                  {userProfile ? 'AI-powered playbook c' : 'C'}ompleted on {createdDate}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Save to Dashboard Button */}
              <Button
                variant="default"
                size="sm"
                onClick={handleSaveToDashboard}
                disabled={isSaving}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700"
              >
                <Save className="w-4 h-4" />
                {isSaving ? "Saving..." : saveSuccess ? "Saved!" : "Save to Dashboard"}
              </Button>
              {onStartOver && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onStartOver}
                  className="flex items-center gap-2 bg-transparent"
                >
                  <RotateCcw className="w-4 h-4" />
                  Start Over
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(generateMarkdown(), "full")}
                className="flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                {copiedSection === "full" ? "Copied!" : "Copy All"}
              </Button>
              <ExportButton 
                onExport={async (format) => {
                  if (!playbook?.id) {
                    // If no ID, use legacy export for unsaved playbooks
                    await handleExport()
                    return
                  }
                  
                  try {
                    const result = await PlaybookApi.exportPlaybook(playbook, format)
                    // Open download URL in new tab
                    window.open(result.fileUrl, '_blank')
                  } catch (error) {
                    console.error('Export failed:', error)
                    // Fallback to legacy export
                    await handleExport()
                  }
                }}
                className="bg-transparent"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-4xl mx-auto p-6">
        {/* Success Notification */}
        {saveSuccess && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <Card className="border-emerald-200 bg-emerald-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">Playbook saved to dashboard successfully!</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Playbook Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl mb-2">{playbook.title}</CardTitle>
                  <p className="text-muted-foreground">
                    A comprehensive strategic guide tailored for your organization
                  </p>
                </div>
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">
                  Complete
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span>Created: {createdDate}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-muted-foreground" />
                  <span>{playbook.metadata.organizationType}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-muted-foreground" />
                  <span>{playbook.sections.length} Sections</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Playbook Sections */}
        <div className="space-y-6">
          {playbook.sections.map((section, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">{getSectionIcon(section.title)}</div>
                      <CardTitle className="text-lg">{section.title}</CardTitle>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        let sectionText = `## ${section.title}\n\n${section.content}`
                        if (section.subsections) {
                          section.subsections.forEach((sub) => {
                            sectionText += `\n\n### ${sub.title}\n\n${sub.content}`
                          })
                        }
                        copyToClipboard(sectionText, section.title)
                      }}
                      className="flex items-center gap-2"
                    >
                      <Copy className="w-4 h-4" />
                      {copiedSection === section.title ? "Copied!" : "Copy"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="prose prose-sm max-w-none">
                  <p className="mb-4 text-muted-foreground leading-relaxed">{section.content}</p>

                  {section.subsections && section.subsections.length > 0 && (
                    <div className="space-y-4">
                      {section.subsections.map((subsection, subIndex) => (
                        <div key={subIndex}>
                          <h3 className="text-lg font-semibold mt-6 mb-3 text-foreground">{subsection.title}</h3>
                          <p className="mb-4 text-muted-foreground leading-relaxed">{subsection.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Footer Actions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-2">Your Playbook is Ready!</h3>
              <p className="text-muted-foreground mb-6">
                This comprehensive guide provides strategic direction for your AI implementation journey.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <ExportButton 
                  onExport={async (format) => {
                    if (!playbook?.id) {
                      // If no ID, use legacy export for unsaved playbooks  
                      await handleExport()
                      return
                    }
                    
                    try {
                      const result = await PlaybookApi.exportPlaybook(playbook, format)
                      // Open download URL in new tab
                      window.open(result.fileUrl, '_blank')
                    } catch (error) {
                      console.error('Export failed:', error)
                      // Fallback to legacy export
                      await handleExport()
                    }
                  }}
                />
                <Button
                  variant="outline"
                  onClick={() => copyToClipboard(generateMarkdown(), "full")}
                  className="flex items-center gap-2"
                >
                  <Copy className="w-4 h-4" />
                  Copy to Clipboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
