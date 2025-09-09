'use client'

import { useRouter } from 'next/navigation'
import { RunOfShowDocument } from '@/features/run-of-show/components/completion/RunOfShowDocument'
import { useState, useEffect } from 'react'
import { useToast } from '@/hooks/use-toast'
import type { RunOfShowContent } from '@/features/run-of-show/types'

interface RunOfShowViewerClientProps {
  documentId: string
}

/**
 * @component RunOfShowViewerClient
 * @purpose Client-side wrapper for viewing completed Run of Show documents
 * @context Document viewing page for completed Run of Shows
 * @dependencies RunOfShowDocument component for displaying completed documents
 */
export function RunOfShowViewerClient({ documentId }: RunOfShowViewerClientProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [content, setContent] = useState<RunOfShowContent | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Load document content
  useEffect(() => {
    const loadDocument = async () => {
      try {
        setIsLoading(true)
        // TODO: Replace with actual document fetching from GraphQL
        // For now, create mock content to demonstrate the interface
        const mockContent: RunOfShowContent = {
          metadata: {
            version: '1.0.0',
            createdWith: 'BUILDER'
          },
          overview: {
            title: 'Sample Run of Show',
            description: 'A comprehensive workflow documentation created through conversational AI',
            objective: 'Demonstrate the Run of Show viewing experience',
            estimatedDuration: 45,
            complexity: 'STRATEGIC'
          },
          stakeholders: [
            {
              id: '1',
              name: 'Project Manager',
              role: 'Oversight',
              department: 'Operations',
              contactInfo: { email: 'pm@example.com' },
              responsibilities: ['Coordinate team activities', 'Monitor progress']
            }
          ],
          workflow: {
            steps: [
              {
                id: 'step-1',
                title: 'Project Initialization',
                description: 'Set up project structure and team assignments',
                type: 'PROCESS',
                assignedStakeholder: 'Project Manager',
                estimatedDuration: 15,
                position: { x: 100, y: 100 }
              }
            ],
            connections: [],
            layout: {
              type: 'LINEAR',
              direction: 'LR'
            }
          },
          timeline: {
            totalDuration: 45,
            criticalPath: ['step-1'],
            milestones: []
          },
          quality: {
            checkpoints: [],
            successMetrics: []
          },
          resources: {
            files: [],
            links: [],
            templates: []
          },
          troubleshooting: {
            commonIssues: [],
            escalationPaths: []
          }
        }
        
        setContent(mockContent)
      } catch (error) {
        console.error('Failed to load Run of Show:', error)
        toast({
          title: 'Loading Failed',
          description: 'Unable to load the Run of Show document.',
          variant: 'destructive'
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadDocument()
  }, [documentId, toast])

  const handleSave = async () => {
    if (!content) return
    
    try {
      setIsSaving(true)
      // TODO: Implement save functionality
      toast({
        title: 'Saved',
        description: 'Run of Show has been saved successfully.'
      })
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: 'There was an error saving your changes.',
        variant: 'destructive'
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/run-of-show/${documentId}`
    navigator.clipboard.writeText(shareUrl)
    toast({
      title: 'Link Copied',
      description: 'Share link has been copied to clipboard.'
    })
  }

  const handleExport = () => {
    // TODO: Implement export functionality
    toast({
      title: 'Export Started',
      description: 'Your Run of Show export will be ready shortly.'
    })
  }

  const handleOptimize = () => {
    // TODO: Navigate to Stage 3 QUEUE optimization
    toast({
      title: 'Coming Soon',
      description: 'Strategic optimization with QUEUE will be available in Stage 3.',
      variant: 'default'
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your Run of Show...</p>
        </div>
      </div>
    )
  }

  if (!content) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Document Not Found</h2>
          <p className="text-gray-600 mb-4">The Run of Show you're looking for could not be found.</p>
          <button 
            onClick={() => router.push('/dashboard')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <RunOfShowDocument
      content={content}
      onSave={handleSave}
      onShare={handleShare}
      onExport={handleExport}
      onOptimize={handleOptimize}
      isSaving={isSaving}
    />
  )
}