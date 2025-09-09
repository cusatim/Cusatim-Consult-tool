"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Sparkles, Clock, TrendingUp, Award, ChevronRight, 
  Filter, Search, Info, Star, Zap, Target, Users,
  BookOpen, Settings, Shield, Rocket
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { SimpleUserProfile } from "@/features/onboarding/types"
import type { PlaybookTemplate } from "../data/templates"
import { TemplateRecommendationService, type TemplateRecommendation } from "../services/template-recommendation.service"
import { playbookTemplates } from "../data/templates"

interface TemplateSelectionProps {
  userProfile: SimpleUserProfile | null
  onSelectTemplate: (template: PlaybookTemplate) => void
  onSkipSelection?: () => void
}

const categoryIcons = {
  strategy: <Target className="w-5 h-5" />,
  operations: <Settings className="w-5 h-5" />,
  compliance: <Shield className="w-5 h-5" />,
  transformation: <Rocket className="w-5 h-5" />,
  management: <Users className="w-5 h-5" />
}

const difficultyColors = {
  beginner: 'bg-green-100 text-green-800',
  intermediate: 'bg-yellow-100 text-yellow-800',
  advanced: 'bg-red-100 text-red-800'
}

export default function TemplateSelection({ 
  userProfile, 
  onSelectTemplate,
  onSkipSelection 
}: TemplateSelectionProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [recommendations, setRecommendations] = useState<TemplateRecommendation[]>([])
  const [filteredTemplates, setFilteredTemplates] = useState<PlaybookTemplate[]>(playbookTemplates)
  const [hoveredTemplate, setHoveredTemplate] = useState<string | null>(null)

  // Get personalized recommendations
  useEffect(() => {
    if (userProfile) {
      const recs = TemplateRecommendationService.getRecommendations(userProfile)
      setRecommendations(recs)
    } else {
      // Fallback recommendations
      const fallback = TemplateRecommendationService.getFallbackTemplates()
      setRecommendations(fallback.map(t => ({
        template: t,
        score: 50,
        reasons: ['Popular choice', 'Great for getting started'],
        matchType: 'suggested' as const
      })))
    }
  }, [userProfile])

  // Filter templates based on search and category
  useEffect(() => {
    let filtered = [...playbookTemplates]
    
    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(template =>
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        template.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    }
    
    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter(template => template.category === selectedCategory)
    }
    
    setFilteredTemplates(filtered)
  }, [searchQuery, selectedCategory])

  // Get top 3 recommendations
  const topRecommendations = recommendations.slice(0, 3)
  
  // Get recommendation for a specific template
  const getRecommendation = (templateId: string): TemplateRecommendation | undefined => {
    return recommendations.find(r => r.template.id === templateId)
  }

  const handleSelectTemplate = (template: PlaybookTemplate) => {
    // Track selection for analytics
    console.log('Template selected:', template.id, 'User profile:', userProfile)
    onSelectTemplate(template)
  }

  const getMatchBadge = (matchType: TemplateRecommendation['matchType']) => {
    switch (matchType) {
      case 'perfect':
        return <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">Perfect Match</Badge>
      case 'strong':
        return <Badge className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white">Strong Match</Badge>
      case 'good':
        return <Badge variant="secondary">Good Match</Badge>
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Choose Your Playbook Template
          </h1>
          <p className="text-xl text-gray-600">
            {userProfile ? (
              <>We've recommended templates perfect for your {userProfile.industry} {userProfile.role} role</>
            ) : (
              <>Select a template to get started with your strategic playbook</>
            )}
          </p>
        </motion.div>

        {/* Top Recommendations */}
        {topRecommendations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <div className="flex items-center mb-4">
              <Sparkles className="w-6 h-6 text-yellow-500 mr-2" />
              <h2 className="text-2xl font-semibold text-gray-900">Recommended for You</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {topRecommendations.map((rec, index) => (
                <motion.div
                  key={rec.template.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 + index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  onHoverStart={() => setHoveredTemplate(rec.template.id)}
                  onHoverEnd={() => setHoveredTemplate(null)}
                >
                  <Card className="h-full border-2 border-transparent hover:border-cyan-400 transition-all cursor-pointer relative overflow-hidden">
                    {/* Match badge */}
                    <div className="absolute top-4 right-4 z-10">
                      {getMatchBadge(rec.matchType)}
                    </div>
                    
                    {/* Gradient background for top recommendations */}
                    {index === 0 && (
                      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-blue-500/5" />
                    )}
                    
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between mb-2">
                        <span className="text-3xl">{rec.template.icon}</span>
                        <div className="flex items-center text-sm text-gray-500">
                          <Clock className="w-4 h-4 mr-1" />
                          {userProfile 
                            ? TemplateRecommendationService.getAdjustedTime(rec.template, userProfile.techComfortLevel)
                            : rec.template.estimatedTime
                          } min
                        </div>
                      </div>
                      <CardTitle className="text-xl">{rec.template.name}</CardTitle>
                      <p className="text-sm text-gray-600 mt-2">{rec.template.description}</p>
                    </CardHeader>
                    
                    <CardContent>
                      {/* Reasons for recommendation */}
                      <div className="mb-4">
                        {rec.reasons.slice(0, 2).map((reason, i) => (
                          <div key={i} className="flex items-center text-sm text-gray-700 mb-1">
                            <Star className="w-3 h-3 text-yellow-500 mr-1" />
                            {reason}
                          </div>
                        ))}
                      </div>
                      
                      {/* Tags */}
                      <div className="flex flex-wrap gap-1 mb-4">
                        <Badge variant="outline" className={difficultyColors[rec.template.difficulty]}>
                          {rec.template.difficulty}
                        </Badge>
                        {rec.template.tags.slice(0, 2).map(tag => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      
                      {/* Outcomes preview */}
                      <div className="border-t pt-3">
                        <p className="text-xs font-medium text-gray-700 mb-2">You'll create:</p>
                        <ul className="text-xs text-gray-600 space-y-1">
                          {rec.template.outcomes.slice(0, 2).map((outcome, i) => (
                            <li key={i} className="flex items-start">
                              <ChevronRight className="w-3 h-3 mr-1 mt-0.5 text-cyan-500" />
                              {outcome}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      {/* Action button */}
                      <Button 
                        onClick={() => handleSelectTemplate(rec.template)}
                        className="w-full mt-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
                      >
                        <Zap className="w-4 h-4 mr-2" />
                        {TemplateRecommendationService.generateCTAText(rec.template, userProfile || undefined)}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Browse All Templates */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-gray-900">All Templates</h2>
            
            {/* Search and Filter */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-64"
                />
              </div>
            </div>
          </div>

          {/* Category Tabs */}
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-6">
            <TabsList className="grid grid-cols-6 w-full max-w-2xl">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="strategy">Strategy</TabsTrigger>
              <TabsTrigger value="operations">Operations</TabsTrigger>
              <TabsTrigger value="compliance">Compliance</TabsTrigger>
              <TabsTrigger value="transformation">Transform</TabsTrigger>
              <TabsTrigger value="management">Manage</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Template Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => {
              const recommendation = getRecommendation(template.id)
              const isHovered = hoveredTemplate === template.id
              
              return (
                <motion.div
                  key={template.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                  onHoverStart={() => setHoveredTemplate(template.id)}
                  onHoverEnd={() => setHoveredTemplate(null)}
                >
                  <Card className="h-full hover:shadow-lg transition-all cursor-pointer">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{template.icon}</span>
                          {categoryIcons[template.category]}
                        </div>
                        {recommendation && getMatchBadge(recommendation.matchType)}
                      </div>
                      <CardTitle className="text-lg mt-2">{template.name}</CardTitle>
                      <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                    </CardHeader>
                    
                    <CardContent>
                      {/* Quick stats */}
                      <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {template.estimatedTime} min
                        </div>
                        <Badge variant="outline" className={difficultyColors[template.difficulty]}>
                          {template.difficulty}
                        </Badge>
                      </div>
                      
                      {/* Industries and roles */}
                      <div className="text-xs text-gray-600 mb-3">
                        <p className="mb-1">
                          <strong>For:</strong> {template.industries.slice(0, 2).join(', ')}
                          {template.industries.length > 2 && ` +${template.industries.length - 2}`}
                        </p>
                        <p>
                          <strong>Role:</strong> {template.roles.slice(0, 2).join(', ')}
                          {template.roles.length > 2 && ` +${template.roles.length - 2}`}
                        </p>
                      </div>
                      
                      {/* Action button */}
                      <Button 
                        onClick={() => handleSelectTemplate(template)}
                        variant={recommendation && recommendation.score > 60 ? "default" : "outline"}
                        className="w-full"
                      >
                        Select Template
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>

          {/* No results */}
          {filteredTemplates.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No templates found matching your criteria.</p>
              <Button 
                onClick={() => {
                  setSearchQuery("")
                  setSelectedCategory("all")
                }}
                variant="outline"
                className="mt-4"
              >
                Clear Filters
              </Button>
            </div>
          )}
        </motion.div>

        {/* Skip option */}
        {onSkipSelection && (
          <div className="text-center mt-8 pb-8">
            <Button 
              onClick={onSkipSelection}
              variant="ghost"
              className="text-gray-500 hover:text-gray-700"
            >
              Skip and start from scratch
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}