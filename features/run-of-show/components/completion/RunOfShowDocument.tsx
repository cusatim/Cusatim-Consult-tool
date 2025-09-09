'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { 
  BookOpen, 
  Users, 
  Clock, 
  CheckCircle, 
  Download, 
  Share2, 
  Settings, 
  Sparkles,
  ArrowRight,
  Save,
  FileText,
  Zap
} from 'lucide-react'
import type { RunOfShowContent } from '../../types'

interface RunOfShowDocumentProps {
  content: RunOfShowContent
  onSave: () => Promise<void>
  onShare: () => void
  onExport: () => void
  onOptimize: () => void
  isSaving?: boolean
  className?: string
}

interface CompletionStats {
  stepsCreated: number
  stakeholdersIdentified: number
  estimatedTimeMinutes: number
  completionTime: string
}

/**
 * @component RunOfShowDocument
 * @purpose Document completion celebration with strategic value realization
 * @context Post-conversation completion - celebrates user achievement and provides strategic actions
 * @dependencies RunOfShowContent from conversational creation, dashboard integration for save
 * @architecture Celebration → Value summary → Strategic actions → Future opportunities
 */
export function RunOfShowDocument({
  content,
  onSave,
  onShare,
  onExport,
  onOptimize,
  isSaving = false,
  className = ''
}: RunOfShowDocumentProps) {
  const router = useRouter()
  const [activeView, setActiveView] = useState<'overview' | 'details' | 'stakeholders' | 'timeline'>('overview')

  // Calculate completion statistics
  const completionStats: CompletionStats = {
    stepsCreated: content.workflow?.steps?.length || 0,
    stakeholdersIdentified: content.stakeholders?.length || 0,
    estimatedTimeMinutes: content.timeline?.totalDuration || 0,
    completionTime: new Date().toLocaleString()
  }

  const handleViewDashboard = () => {
    router.push('/dashboard')
  }

  return (
    <div className={`max-w-6xl mx-auto p-6 space-y-8 ${className}`}>
      {/* Completion Celebration Header */}
      <div className="text-center bg-gradient-to-br from-green-50 to-blue-50 rounded-xl p-8 border-2 border-green-200">
        <div className="flex items-center justify-center mb-4">
          <div className="bg-green-500 rounded-full p-3 mr-4">
            <CheckCircle className="w-8 h-8 text-white" />
          </div>
          <div className="bg-yellow-400 rounded-full p-3">
            <Sparkles className="w-8 h-8 text-yellow-800" />
          </div>
        </div>
        
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Amazing! You just created what most consultants charge $5K for!
        </h1>
        
        <p className="text-lg text-gray-700 max-w-2xl mx-auto">
          In just {completionStats.completionTime.split(',')[1]}, you've built a comprehensive strategic workflow 
          that would typically require hours of meetings and expensive consulting engagement.
        </p>
      </div>

      {/* Achievement Summary */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-emerald-50 border-emerald-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-emerald-700">{completionStats.stepsCreated}</div>
            <div className="text-sm text-emerald-600">Workflow Steps Mapped</div>
            <div className="text-xs text-emerald-500 mt-1">Complete visual process</div>
          </CardContent>
        </Card>
        
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-700">{completionStats.stakeholdersIdentified}</div>
            <div className="text-sm text-blue-600">Stakeholders Identified</div>
            <div className="text-xs text-blue-500 mt-1">Clear responsibilities</div>
          </CardContent>
        </Card>
        
        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-700">{completionStats.estimatedTimeMinutes}min</div>
            <div className="text-sm text-purple-600">Estimated Duration</div>
            <div className="text-xs text-purple-500 mt-1">Timeline optimized</div>
          </CardContent>
        </Card>
        
        <Card className="bg-orange-50 border-orange-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-700">Strategic</div>
            <div className="text-sm text-orange-600">Quality Level</div>
            <div className="text-xs text-orange-500 mt-1">Consultant-grade</div>
          </CardContent>
        </Card>
      </div>

      {/* Document Value Proposition */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            Your Run of Show Includes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-gray-900">Complete visual workflow with timing</div>
              <div className="text-sm text-gray-600">Mapped through natural conversation in minutes</div>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-gray-900">Stakeholder responsibilities clearly defined</div>
              <div className="text-sm text-gray-600">AI-extracted from your organizational knowledge</div>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-gray-900">Process steps with detailed procedures</div>
              <div className="text-sm text-gray-600">Actionable instructions ready for implementation</div>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-gray-900">Strategic analysis and optimization opportunities</div>
              <div className="text-sm text-gray-600">AI-powered insights for process improvement</div>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-gray-900">Professional documentation ready for sharing</div>
              <div className="text-sm text-gray-600">Executive-grade deliverable for team alignment</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Strategic Action Buttons */}
      <div className="bg-gray-50 rounded-xl p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">What would you like to do with your strategic document?</h3>
        
        <div className="grid md:grid-cols-2 gap-4">
          <Button 
            onClick={onSave}
            disabled={isSaving}
            className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white h-auto p-4 justify-start"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <Save className="w-5 h-5" />
                <div className="text-left">
                  <div className="font-medium">Save to Dashboard</div>
                  <div className="text-xs text-blue-100">Organize as strategic asset</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4" />
            </div>
          </Button>
          
          <Button 
            onClick={onShare}
            variant="outline"
            className="h-auto p-4 justify-start border-2 hover:bg-gray-50"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <Share2 className="w-5 h-5 text-gray-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Share with Team</div>
                  <div className="text-xs text-gray-500">Send definitive process guide</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
            </div>
          </Button>
          
          <Button 
            onClick={onOptimize}
            variant="outline" 
            className="h-auto p-4 justify-start border-2 border-purple-200 hover:bg-purple-50"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <Zap className="w-5 h-5 text-purple-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Optimize with QUEUE</div>
                  <div className="text-xs text-purple-600">AI strategic analysis & improvements</div>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">Stage 3</Badge>
            </div>
          </Button>
          
          <Button 
            onClick={onExport}
            variant="outline"
            className="h-auto p-4 justify-start border-2 hover:bg-gray-50"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5 text-gray-600" />
                <div className="text-left">
                  <div className="font-medium text-gray-900">Export Professional PDF</div>
                  <div className="text-xs text-gray-500">Executive presentation ready</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400" />
            </div>
          </Button>
        </div>
      </div>

      {/* Document Preview Navigation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-gray-700" />
            Document Preview
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant={activeView === 'overview' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveView('overview')}
            >
              Overview
            </Button>
            <Button
              variant={activeView === 'details' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveView('details')}
            >
              Process Steps
            </Button>
            <Button
              variant={activeView === 'stakeholders' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveView('stakeholders')}
            >
              Stakeholders
            </Button>
            <Button
              variant={activeView === 'timeline' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveView('timeline')}
            >
              Timeline
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {activeView === 'overview' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">{content.overview?.title || 'Process Overview'}</h4>
                <p className="text-gray-700 mb-2">{content.overview?.description || 'Comprehensive workflow documentation'}</p>
                <p className="text-sm text-gray-600">{content.overview?.objective || 'Strategic process optimization and knowledge transfer'}</p>
              </div>
              <Separator />
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="font-medium text-gray-900">Complexity</div>
                  <Badge variant="secondary">{content.overview?.complexity || 'STRATEGIC'}</Badge>
                </div>
                <div>
                  <div className="font-medium text-gray-900">Duration</div>
                  <div className="text-gray-700">{content.overview?.estimatedDuration || completionStats.estimatedTimeMinutes} minutes</div>
                </div>
                <div>
                  <div className="font-medium text-gray-900">Created</div>
                  <div className="text-gray-700">{completionStats.completionTime.split(',')[0]}</div>
                </div>
              </div>
            </div>
          )}

          {activeView === 'details' && (
            <div className="space-y-3">
              {content.workflow?.steps?.map((step, index) => (
                <div key={step.id} className="border rounded-lg p-3">
                  <div className="flex items-start gap-3">
                    <div className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900">{step.title}</h5>
                      {step.description && (
                        <p className="text-sm text-gray-600 mt-1">{step.description}</p>
                      )}
                      {step.assignedStakeholder && (
                        <div className="flex items-center gap-2 mt-2">
                          <Users className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">{step.assignedStakeholder}</span>
                        </div>
                      )}
                      {step.estimatedDuration && (
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">{step.estimatedDuration} minutes</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )) || (
                <div className="text-center py-8 text-gray-500">
                  Process steps will be displayed here
                </div>
              )}
            </div>
          )}

          {activeView === 'stakeholders' && (
            <div className="space-y-3">
              {content.stakeholders?.map((stakeholder, index) => (
                <div key={stakeholder.id} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h5 className="font-medium text-gray-900">{stakeholder.name}</h5>
                      <p className="text-sm text-gray-600">{stakeholder.role}</p>
                      {stakeholder.department && (
                        <Badge variant="outline" className="text-xs mt-1">{stakeholder.department}</Badge>
                      )}
                    </div>
                    <div className="text-right text-sm text-gray-500">
                      {stakeholder.responsibilities?.length || 0} responsibilities
                    </div>
                  </div>
                </div>
              )) || (
                <div className="text-center py-8 text-gray-500">
                  Stakeholder information will be displayed here
                </div>
              )}
            </div>
          )}

          {activeView === 'timeline' && (
            <div className="space-y-4">
              <div className="text-center py-8 text-gray-500">
                Interactive timeline visualization will be displayed here
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Footer Call-to-Action */}
      <div className="text-center bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6">
        <h4 className="text-lg font-semibold text-gray-900 mb-2">Ready to become a strategic document expert?</h4>
        <p className="text-gray-600 mb-4">
          This is just the beginning. Continue your journey to master strategic thinking and process optimization.
        </p>
        <div className="flex gap-3 justify-center">
          <Button onClick={handleViewDashboard} variant="outline">
            <BookOpen className="w-4 h-4 mr-2" />
            Return to Dashboard
          </Button>
          <Button 
            onClick={onOptimize}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            <Zap className="w-4 h-4 mr-2" />
            Continue to Strategic Optimization
          </Button>
        </div>
      </div>
    </div>
  )
}