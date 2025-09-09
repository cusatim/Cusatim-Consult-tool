/**
 * RunOfShowBuilder - Main Visual Workflow Builder Component
 * 
 * This is the main component for the Run of Show Builder feature. It provides a comprehensive
 * visual workflow building interface that allows users to create professional-grade process
 * documentation with stakeholder mapping, timeline visualization, and detailed step management.
 * 
 * Features:
 * - Drag-and-drop visual workflow building
 * - Stakeholder identification and assignment
 * - Process step creation and editing
 * - Timeline and dependency management
 * - Resource attachment and management
 * - Quality checkpoints and validation
 * - Professional export capabilities
 * 
 * Architecture:
 * - Extends existing DocumentCreator patterns
 * - Integrates with ReactFlow for visual building
 * - Uses Zustand for state management
 * - Follows existing UI component patterns
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

'use client';

import React, { useState, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Download, Share2, Settings, Play, Pause } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';

// Import types
import type { 
  RunOfShowContent, 
  RunOfShowBuilderState, 
  ProcessStep, 
  Stakeholder,
  RunOfShowExportOptions 
} from '../types/index';

// Import child components
import { RunOfShowEntryPoint } from './RunOfShowEntryPoint';
import { RunOfShowIntroduction } from './RunOfShowIntroduction';
import { ConversationalWorkflowBuilder } from './conversational/ConversationalWorkflowBuilder';
import { StakeholderMapper } from './StakeholderMapper';
import { WorkflowCanvas } from './WorkflowCanvas';
import { ProcessTimeline } from './ProcessTimeline';
import { StepDetailEditor } from './StepDetailEditor';
import { ResourceManager } from './ResourceManager';
import { QualityManager } from './QualityManager';
import { ExportManager } from './ExportManager';
import { RunOfShowDocument } from './completion/RunOfShowDocument';

// Import hooks and utilities
import { useRunOfShowState } from '../hooks/useRunOfShowState';
import { useWorkflowValidation } from '../hooks/useWorkflowValidation';
import { UserProfileWithExperience } from '../hooks/useRunOfShowExperience';

// =============================================================================
// INTERFACES
// =============================================================================

interface RunOfShowBuilderProps {
  /** Document ID if editing existing Run of Show */
  documentId?: string;
  
  /** Template ID if creating from template */
  templateId?: string;
  
  /** Initial content if provided */
  initialContent?: Partial<RunOfShowContent>;
  
  /** User profile with Run of Show experience for experience detection */
  userProfile?: UserProfileWithExperience;
  
  /** Navigation callback */
  onBack: () => void;
  
  /** Save callback */
  onSave?: (content: RunOfShowContent) => Promise<void>;
  
  /** Share callback */
  onShare?: (documentId: string) => void;
}

interface BuilderStage {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  current: boolean;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function RunOfShowBuilder({
  documentId,
  templateId,
  initialContent,
  userProfile,
  onBack,
  onSave,
  onShare
}: RunOfShowBuilderProps) {
  const { toast } = useToast();
  const router = useRouter();
  
  // State management using custom hook
  const {
    runOfShow,
    builderState,
    updateRunOfShow,
    updateBuilderState,
    saveState,
    canUndo,
    canRedo,
    undo,
    redo,
    takeSnapshot
  } = useRunOfShowState(documentId, templateId, initialContent);
  
  // Workflow validation
  const validation = useWorkflowValidation(runOfShow);
  
  // Local component state
  const [currentStage, setCurrentStage] = useState<string>('entry-point');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [skipEducational, setSkipEducational] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Refs
  const workflowCanvasRef = useRef<any>(null);
  
  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================
  
  const stages: BuilderStage[] = useMemo(() => {
    const hasStakeholders = runOfShow.stakeholders.length > 0;
    const hasWorkflow = runOfShow.workflow.steps.length > 0;
    const hasTimeline = runOfShow.timeline.totalDuration > 0;
    const hasQuality = runOfShow.quality.checkpoints.length > 0;
    
    return [
      {
        id: 'entry-point',
        title: 'Getting Started',
        description: 'Choose your creation approach',
        completed: currentStage !== 'entry-point',
        current: currentStage === 'entry-point'
      },
      {
        id: 'introduction',
        title: 'Introduction',
        description: 'Learn about Run of Shows and select process type',
        completed: !!runOfShow.overview.title && currentStage !== 'conversational',
        current: currentStage === 'introduction'
      },
      {
        id: 'conversational',
        title: 'AI Conversation',
        description: 'Build through natural conversation with AI',
        completed: currentStage !== 'conversational' && !!runOfShow.overview.title,
        current: currentStage === 'conversational'
      },
      {
        id: 'stakeholders',
        title: 'Stakeholders',
        description: 'Identify and map process stakeholders',
        completed: hasStakeholders,
        current: currentStage === 'stakeholders'
      },
      {
        id: 'workflow',
        title: 'Visual Workflow',
        description: 'Build drag-and-drop process workflow',
        completed: hasWorkflow,
        current: currentStage === 'workflow'
      },
      {
        id: 'timeline',
        title: 'Timeline',
        description: 'Set timing and dependencies',
        completed: hasTimeline,
        current: currentStage === 'timeline'
      },
      {
        id: 'quality',
        title: 'Quality & Resources',
        description: 'Add checkpoints and resources',
        completed: hasQuality,
        current: currentStage === 'quality'
      },
      {
        id: 'completion',
        title: 'Complete',
        description: 'Review and share your Run of Show',
        completed: validation?.isValid || false,
        current: currentStage === 'completion'
      }
    ];
  }, [runOfShow, validation, currentStage]);
  
  const completionProgress = useMemo(() => {
    const completedStages = stages.filter(s => s.completed).length;
    return Math.round((completedStages / stages.length) * 100);
  }, [stages]);
  
  const currentStageData = stages.find(s => s.id === currentStage);
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  const handleSave = useCallback(async () => {
    try {
      setIsSaving(true);
      takeSnapshot();
      
      const data = {
        title: runOfShow.overview.title || 'Untitled Run of Show',
        description: runOfShow.overview.description,
        overview: runOfShow.overview,
        stakeholders: runOfShow.stakeholders,
        workflow: runOfShow.workflow,
        timeline: runOfShow.timeline,
        qualityCheckpoints: runOfShow.qualityCheckpoints,
        status: 'COMPLETED',
      };
      
      // Determine if this is create or update
      const isUpdate = !!documentId;
      const url = isUpdate ? `/api/run-of-show/${documentId}` : '/api/run-of-show';
      const method = isUpdate ? 'PATCH' : 'POST';
      
      // Call the API to save the Run of Show document
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${isUpdate ? 'update' : 'save'} document`);
      }

      const savedDocument = await response.json();
      
      await onSave?.(runOfShow);
      
      toast({
        title: `Run of Show ${isUpdate ? 'Updated' : 'Saved'}`,
        description: `Your process documentation has been ${isUpdate ? 'updated' : 'saved'} successfully.`,
      });
      
      // Navigate to the saved document (only if it's a new document)
      if (!isUpdate) {
        setTimeout(() => {
          router.push(`/run-of-show/${savedDocument.id}`);
        }, 1500);
      }
      
    } catch (error) {
      console.error('Error saving Run of Show:', error);
      toast({
        title: 'Save Failed',
        description: 'There was an error saving your Run of Show. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  }, [runOfShow, onSave, takeSnapshot, toast, router, documentId]);
  
  const handleStageChange = useCallback((stageId: string) => {
    setCurrentStage(stageId);
    updateBuilderState({ selectedElements: [] });
  }, [updateBuilderState]);
  
  const handleStakeholderUpdate = useCallback((stakeholders: Stakeholder[]) => {
    updateRunOfShow({
      ...runOfShow,
      stakeholders
    });
  }, [runOfShow, updateRunOfShow]);
  
  const handleWorkflowUpdate = useCallback((steps: ProcessStep[], connections: any[]) => {
    updateRunOfShow({
      ...runOfShow,
      workflow: {
        ...runOfShow.workflow,
        steps,
        connections
      }
    });
  }, [runOfShow, updateRunOfShow]);
  
  const handleExport = useCallback(async (options: RunOfShowExportOptions) => {
    try {
      // Export logic will be implemented in ExportManager
      toast({
        title: 'Export Started',
        description: 'Your Run of Show is being exported. This may take a moment.',
      });
      setShowExportDialog(false);
    } catch (error) {
      toast({
        title: 'Export Failed',
        description: 'There was an error exporting your Run of Show.',
        variant: 'destructive',
      });
    }
  }, [toast]);
  
  const handleShare = useCallback(() => {
    if (documentId) {
      onShare?.(documentId);
    } else {
      toast({
        title: 'Save Required',
        description: 'Please save your Run of Show before sharing.',
        variant: 'destructive',
      });
    }
  }, [documentId, onShare, toast]);
  
  const handleStartGuided = useCallback(() => {
    setSkipEducational(false);
    setCurrentStage('introduction');
  }, []);
  
  const handleStartDirect = useCallback(() => {
    setSkipEducational(true);
    // Skip directly to stakeholders stage for experienced users
    setCurrentStage('stakeholders');
  }, []);
  
  const handleStartConversational = useCallback(() => {
    setCurrentStage('conversational');
  }, []);
  
  // =============================================================================
  // KEYBOARD SHORTCUTS
  // =============================================================================
  
  React.useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 's':
            e.preventDefault();
            handleSave();
            break;
          case 'z':
            if (e.shiftKey) {
              e.preventDefault();
              redo();
            } else {
              e.preventDefault();
              undo();
            }
            break;
          case 'y':
            e.preventDefault();
            redo();
            break;
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, [handleSave, undo, redo]);
  
  // =============================================================================
  // RENDER STAGE CONTENT
  // =============================================================================
  
  const renderStageContent = () => {
    switch (currentStage) {
      case 'entry-point':
        return (
          <RunOfShowEntryPoint
            userProfile={userProfile}
            onStartGuided={handleStartGuided}
            onStartDirect={handleStartDirect}
            onStartConversational={handleStartConversational}
          />
        );
        
      case 'introduction':
        return (
          <RunOfShowIntroduction
            runOfShow={runOfShow}
            onUpdate={updateRunOfShow}
            onNext={() => handleStageChange('stakeholders')}
          />
        );
        
      case 'conversational':
        return (
          <ConversationalWorkflowBuilder
            userProfile={userProfile}
            onComplete={(runOfShow) => {
              updateRunOfShow(runOfShow);
              setCurrentStage('completion');
            }}
            onSaveProgress={(partialRunOfShow) => {
              updateRunOfShow({ ...runOfShow, ...partialRunOfShow });
            }}
            onNext={() => handleStageChange('completion')}
            onPrevious={() => handleStageChange('entry-point')}
          />
        );
        
      case 'stakeholders':
        return (
          <StakeholderMapper
            stakeholders={runOfShow.stakeholders}
            onUpdate={handleStakeholderUpdate}
            onNext={() => handleStageChange('workflow')}
            onPrevious={() => handleStageChange('introduction')}
          />
        );
        
      case 'workflow':
        return (
          <WorkflowCanvas
            ref={workflowCanvasRef}
            workflow={runOfShow.workflow}
            stakeholders={runOfShow.stakeholders}
            onUpdate={handleWorkflowUpdate}
            onNext={() => handleStageChange('timeline')}
            onPrevious={() => handleStageChange('stakeholders')}
          />
        );
        
      case 'timeline':
        return (
          <ProcessTimeline
            workflow={runOfShow.workflow}
            timeline={runOfShow.timeline}
            onUpdate={(timeline) => updateRunOfShow({ ...runOfShow, timeline })}
            onNext={() => handleStageChange('quality')}
            onPrevious={() => handleStageChange('workflow')}
          />
        );
        
      case 'quality':
        return (
          <QualityManager
            quality={runOfShow.quality}
            resources={runOfShow.resources}
            onQualityUpdate={(quality) => updateRunOfShow({ ...runOfShow, quality })}
            onResourcesUpdate={(resources) => updateRunOfShow({ ...runOfShow, resources })}
            onNext={() => handleStageChange('completion')}
            onPrevious={() => handleStageChange('timeline')}
          />
        );
        
      case 'completion':
        return (
          <RunOfShowDocument
            content={runOfShow}
            onSave={handleSave}
            onShare={handleShare}
            onExport={() => setShowExportDialog(true)}
            onOptimize={() => {
              toast({
                title: 'Coming Soon',
                description: 'Strategic optimization with QUEUE will be available in Stage 3.',
              });
            }}
            isSaving={isSaving}
          />
        );
        
      default:
        return <div>Stage not implemented</div>;
    }
  };
  
  // =============================================================================
  // MAIN RENDER
  // =============================================================================
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left side - Navigation */}
            <div className="flex items-center">
              <Button onClick={onBack} variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
              
              <div className="ml-6">
                <h1 className="text-xl font-semibold text-gray-900">
                  {runOfShow.overview.title || 'New Run of Show'}
                </h1>
                <div className="flex items-center mt-1">
                  <span className="text-sm text-gray-500 mr-3">
                    {currentStageData?.title} - {currentStageData?.description}
                  </span>
                  <Badge variant={validation?.isValid ? 'default' : 'secondary'}>
                    {validation?.isValid ? 'Valid' : 'In Progress'}
                  </Badge>
                </div>
              </div>
            </div>
            
            {/* Right side - Actions */}
            <div className="flex items-center space-x-3">
              {/* Progress */}
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">Progress</span>
                <Progress value={completionProgress} className="w-20" />
                <span className="text-sm font-medium">{completionProgress}%</span>
              </div>
              
              {/* Undo/Redo */}
              <div className="flex items-center space-x-1">
                <Button
                  onClick={undo}
                  disabled={!canUndo}
                  variant="ghost"
                  size="sm"
                  title="Undo (Ctrl+Z)"
                >
                  ↶
                </Button>
                <Button
                  onClick={redo}
                  disabled={!canRedo}
                  variant="ghost"
                  size="sm"
                  title="Redo (Ctrl+Shift+Z)"
                >
                  ↷
                </Button>
              </div>
              
              {/* Save Status */}
              <div className="text-sm text-gray-500">
                {saveState === 'SAVING' && 'Saving...'}
                {saveState === 'SAVED' && 'Saved'}
                {saveState === 'UNSAVED' && 'Unsaved changes'}
                {saveState === 'ERROR' && 'Error saving'}
              </div>
              
              {/* Main Actions */}
              <Button onClick={handleSave} disabled={saveState === 'SAVING'}>
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
              
              <Button onClick={() => setShowExportDialog(true)} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              
              <Button onClick={handleShare} variant="outline">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">
          {/* Sidebar - Stage Navigation */}
          <div className="w-64 flex-shrink-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Build Process</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <nav className="space-y-1">
                  {stages.map((stage, index) => (
                    <button
                      key={stage.id}
                      onClick={() => handleStageChange(stage.id)}
                      className={`w-full flex items-center px-4 py-3 text-left transition-colors ${
                        stage.current
                          ? 'bg-blue-50 border-r-2 border-blue-500 text-blue-700'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center mr-3">
                        {stage.completed ? (
                          <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                            <span className="text-white text-xs">✓</span>
                          </div>
                        ) : (
                          <div className={`w-5 h-5 rounded-full border-2 ${
                            stage.current ? 'border-blue-500 bg-blue-100' : 'border-gray-300'
                          } flex items-center justify-center`}>
                            <span className={`text-xs ${
                              stage.current ? 'text-blue-600' : 'text-gray-400'
                            }`}>
                              {index + 1}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${
                          stage.current ? 'text-blue-700' : 'text-gray-900'
                        }`}>
                          {stage.title}
                        </p>
                        <p className={`text-xs ${
                          stage.current ? 'text-blue-600' : 'text-gray-500'
                        }`}>
                          {stage.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </nav>
              </CardContent>
            </Card>
            
            {/* Validation Panel */}
            {validation && !validation.isValid && (
              <Card className="mt-4">
                <CardHeader>
                  <CardTitle className="text-sm text-orange-600">Validation Issues</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {[...(validation?.errors || []), ...(validation?.warnings || [])].slice(0, 3).map((issue, index) => (
                      <div key={index} className="text-xs text-gray-600">
                        • {issue.message}
                      </div>
                    ))}
                    {[...(validation?.errors || []), ...(validation?.warnings || [])].length > 3 && (
                      <div className="text-xs text-gray-500">
                        +{[...(validation?.errors || []), ...(validation?.warnings || [])].length - 3} more issues
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          
          {/* Main Content Area */}
          <div className="flex-1 min-w-0">
            {renderStageContent()}
          </div>
        </div>
      </div>
      
      {/* Export Dialog */}
      {showExportDialog && (
        <ExportManager
          runOfShow={runOfShow}
          onExport={handleExport}
          onClose={() => setShowExportDialog(false)}
        />
      )}
    </div>
  );
}

// =============================================================================
// EXPORTS
// =============================================================================

export { RunOfShowBuilder };
export type { RunOfShowBuilderProps };