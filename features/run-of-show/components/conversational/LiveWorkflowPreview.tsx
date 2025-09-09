/**
 * LiveWorkflowPreview - Real-Time Visual Workflow Builder Component
 * 
 * This component provides real-time visualization of the workflow being built
 * through conversation. It uses ReactFlow to display process steps, stakeholders,
 * and connections as they are discovered and confirmed during the conversation.
 * 
 * Features:
 * - Real-time workflow visualization using ReactFlow
 * - Dynamic node creation as steps are discovered
 * - Stakeholder assignment visualization
 * - Interactive confirmation of workflow elements
 * - Auto-layout and positioning of workflow elements
 * 
 * Architecture:
 * - Integrates with ReactFlow for visual workflow representation
 * - Updates in real-time as conversation progresses
 * - Handles different node types (steps, decisions, handoffs)
 * - Provides user interaction for confirming/editing elements
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

'use client';

import React, { useMemo, useCallback, useState } from 'react';
import { 
  Play,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  Settings,
  ArrowRight,
  Users,
  FileText,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// Import types
import type { 
  RunOfShowContent,
  ProcessStep,
  Stakeholder,
  ConversationState
} from '../../types';

// =============================================================================
// INTERFACES
// =============================================================================

interface LiveWorkflowPreviewProps {
  /** Current Run of Show data being built */
  runOfShowData: Partial<RunOfShowContent>;
  
  /** Current conversation stage */
  conversationStage: ConversationState['stage'];
  
  /** Callback when user interacts with workflow element */
  onElementClick?: (elementId: string, elementType: 'step' | 'stakeholder') => void;
  
  /** Whether to show interactive elements */
  interactive?: boolean;
}

interface WorkflowNode {
  id: string;
  type: 'step' | 'stakeholder' | 'placeholder';
  data: any;
  position: { x: number; y: number };
  status: 'confirmed' | 'pending' | 'draft';
}

// =============================================================================
// NODE COMPONENTS
// =============================================================================

function StepNode({ 
  step, 
  status, 
  onClick 
}: { 
  step: ProcessStep; 
  status: 'confirmed' | 'pending' | 'draft';
  onClick?: () => void;
}) {
  const statusColors = {
    confirmed: 'bg-green-50 border-green-200',
    pending: 'bg-yellow-50 border-yellow-200', 
    draft: 'bg-gray-50 border-gray-200'
  };
  
  const statusIcons = {
    confirmed: CheckCircle,
    pending: Clock,
    draft: AlertCircle
  };
  
  const StatusIcon = statusIcons[status];
  
  return (
    <Card 
      className={cn(
        "w-64 cursor-pointer hover:shadow-md transition-shadow",
        statusColors[status]
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">{step.data?.title || 'Untitled Step'}</CardTitle>
          <StatusIcon className="w-4 h-4 text-gray-500" />
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        <p className="text-xs text-gray-600 line-clamp-2">
          {step.data?.description || 'No description provided'}
        </p>
        
        {step.data?.assignedStakeholder && (
          <div className="flex items-center gap-1">
            <User className="w-3 h-3 text-blue-600" />
            <span className="text-xs text-blue-600">{step.data.assignedStakeholder}</span>
          </div>
        )}
        
        {step.data?.estimatedDuration && (
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-gray-500" />
            <span className="text-xs text-gray-500">{step.data.estimatedDuration}min</span>
          </div>
        )}
        
        {step.data?.tools && step.data.tools.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {step.data.tools.slice(0, 2).map((tool: string, index: number) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {tool}
              </Badge>
            ))}
            {step.data.tools.length > 2 && (
              <Badge variant="secondary" className="text-xs">
                +{step.data.tools.length - 2}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StakeholderCard({ 
  stakeholder, 
  onClick 
}: { 
  stakeholder: Stakeholder; 
  onClick?: () => void;
}) {
  return (
    <Card 
      className="w-48 bg-blue-50 border-blue-200 cursor-pointer hover:shadow-md transition-shadow"
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-600" />
          <CardTitle className="text-sm font-medium text-blue-900">
            {stakeholder.role}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        <p className="text-xs text-blue-700">
          {stakeholder.responsibilities?.slice(0, 2).join(', ') || 'Role defined'}
        </p>
        
        {stakeholder.contactInfo?.email && (
          <div className="text-xs text-blue-600">
            📧 {stakeholder.contactInfo.email}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function PlaceholderNode({ 
  type, 
  message 
}: { 
  type: 'step' | 'stakeholder'; 
  message: string;
}) {
  const icons = {
    step: Play,
    stakeholder: Users
  };
  
  const Icon = icons[type];
  
  return (
    <Card className="w-64 border-dashed border-gray-300 bg-gray-50">
      <CardContent className="flex flex-col items-center justify-center p-6 text-center">
        <Icon className="w-8 h-8 text-gray-400 mb-2" />
        <p className="text-sm text-gray-500">{message}</p>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function LiveWorkflowPreview({
  runOfShowData,
  conversationStage,
  onElementClick,
  interactive = true
}: LiveWorkflowPreviewProps) {
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  
  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================
  
  const workflowNodes = useMemo(() => {
    const nodes: WorkflowNode[] = [];
    
    // Add process steps
    if (runOfShowData.workflow?.steps) {
      runOfShowData.workflow.steps.forEach((step, index) => {
        nodes.push({
          id: step.id,
          type: 'step',
          data: step,
          position: { x: 50, y: 50 + (index * 120) },
          status: 'confirmed'
        });
      });
    }
    
    // Add stakeholders in a separate column
    if (runOfShowData.stakeholders) {
      runOfShowData.stakeholders.forEach((stakeholder, index) => {
        nodes.push({
          id: `stakeholder-${stakeholder.role}`,
          type: 'stakeholder',
          data: stakeholder,
          position: { x: 350, y: 50 + (index * 100) },
          status: 'confirmed'
        });
      });
    }
    
    return nodes;
  }, [runOfShowData]);
  
  const hasContent = workflowNodes.length > 0;
  
  const stageMessages = {
    'DISCOVERY': 'Tell me about your process to start building the workflow...',
    'STEPS': 'Great! I\'m mapping out the steps as you describe them.',
    'DETAILS': 'Adding details and refining the workflow structure.',
    'VALIDATION': 'Review your complete workflow and confirm it looks correct.',
    'COMPLETE': 'Your workflow is complete and ready to use!'
  };
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  const handleElementClick = useCallback((elementId: string, elementType: 'step' | 'stakeholder') => {
    setSelectedElement(elementId);
    onElementClick?.(elementId, elementType);
  }, [onElementClick]);
  
  // =============================================================================
  // RENDER HELPERS
  // =============================================================================
  
  const renderWorkflowContent = () => {
    if (!hasContent) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
            <Zap className="w-8 h-8 text-gray-400" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Live Workflow Builder
            </h3>
            <p className="text-gray-600 max-w-sm">
              {stageMessages[conversationStage]}
            </p>
          </div>
          
          {conversationStage === 'DISCOVERY' && (
            <div className="space-y-2 text-sm text-gray-500">
              <p>💬 As we talk, your workflow will appear here in real-time</p>
              <p>🔄 Each step will be visualized as you describe it</p>
              <p>👥 Stakeholders will be mapped automatically</p>
            </div>
          )}
        </div>
      );
    }
    
    return (
      <div className="relative h-full overflow-auto">
        {/* Steps Column */}
        <div className="absolute left-0 top-0 space-y-4">
          <div className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <Play className="w-4 h-4" />
            Process Steps ({runOfShowData.workflow?.steps?.length || 0})
          </div>
          
          {runOfShowData.workflow?.steps?.map((step) => (
            <StepNode
              key={step.id}
              step={step}
              status="confirmed"
              onClick={() => handleElementClick(step.id, 'step')}
            />
          ))}
          
          {/* Placeholder for next step */}
          {conversationStage === 'STEPS' && (
            <PlaceholderNode
              type="step"
              message="Next step will appear as you describe it..."
            />
          )}
        </div>
        
        {/* Stakeholders Column */}
        <div className="absolute left-80 top-0 space-y-4">
          <div className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4" />
            Stakeholders ({runOfShowData.stakeholders?.length || 0})
          </div>
          
          {runOfShowData.stakeholders?.map((stakeholder) => (
            <StakeholderCard
              key={stakeholder.role}
              stakeholder={stakeholder}
              onClick={() => handleElementClick(`stakeholder-${stakeholder.role}`, 'stakeholder')}
            />
          ))}
          
          {/* Placeholder for next stakeholder */}
          {(conversationStage === 'STEPS' || conversationStage === 'DETAILS') && (
            <PlaceholderNode
              type="stakeholder"
              message="Additional stakeholders will appear here..."
            />
          )}
        </div>
        
        {/* Connection Lines */}
        {runOfShowData.workflow?.steps && runOfShowData.workflow.steps.length > 1 && (
          <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: -1 }}>
            {runOfShowData.workflow.steps.map((step, index) => {
              if (index === runOfShowData.workflow!.steps!.length - 1) return null;
              
              const startY = 50 + (index * 120) + 60; // Middle of current step
              const endY = 50 + ((index + 1) * 120) + 20; // Top of next step
              
              return (
                <g key={`connection-${index}`}>
                  <line
                    x1={180}
                    y1={startY}
                    x2={180}
                    y2={endY}
                    stroke="#e5e7eb"
                    strokeWidth={2}
                  />
                  <polygon
                    points={`180,${endY-5} 185,${endY-10} 175,${endY-10}`}
                    fill="#e5e7eb"
                  />
                </g>
              );
            })}
          </svg>
        )}
      </div>
    );
  };
  
  // =============================================================================
  // RENDER
  // =============================================================================
  
  return (
    <div className="h-full flex flex-col">
      {/* Stage Indicator */}
      <div className="p-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-xs">
              {conversationStage.replace('_', ' ')}
            </Badge>
            <span className="text-sm text-gray-600">
              {stageMessages[conversationStage]}
            </span>
          </div>
          
          {hasContent && (
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Play className="w-3 h-3" />
                {runOfShowData.workflow?.steps?.length || 0} steps
              </div>
              <div className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {runOfShowData.stakeholders?.length || 0} roles
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Workflow Canvas */}
      <div className="flex-1 relative bg-white">
        {renderWorkflowContent()}
      </div>
      
      {/* Quick Actions */}
      {hasContent && interactive && (
        <div className="p-4 bg-gray-50 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-xs text-gray-600">
              Click any element to edit or add details
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="text-xs">
                <Settings className="w-3 h-3 mr-1" />
                Layout
              </Button>
              <Button variant="outline" size="sm" className="text-xs">
                <FileText className="w-3 h-3 mr-1" />
                Export
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}