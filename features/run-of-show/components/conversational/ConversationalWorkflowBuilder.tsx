/**
 * ConversationalWorkflowBuilder - Main Conversational Interface Component
 * 
 * This component orchestrates the conversational Run of Show creation experience.
 * It combines natural language conversation with real-time visual workflow building
 * to create comprehensive process documentation through AI-powered dialogue.
 * 
 * Features:
 * - Natural conversation interface for process discovery
 * - Real-time visual workflow construction
 * - Context-aware follow-up questions
 * - Structured data extraction from conversational input
 * - QUEUE integration for process optimization
 * 
 * Architecture:
 * - ChatInterface: Handles user conversation
 * - LiveWorkflowPreview: Real-time ReactFlow visualization
 * - DataExtractionEngine: Claude API integration
 * - ConfirmationCards: User validation of extracted data
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  MessageSquare, 
  Workflow, 
  CheckCircle, 
  Clock, 
  Users, 
  ArrowRight,
  Lightbulb,
  AlertCircle,
  Sparkles
} from 'lucide-react';

// Import child components
import { ChatInterface } from './ChatInterface';
import { LiveWorkflowPreview } from './LiveWorkflowPreview';
import { DataExtractionEngine } from './DataExtractionEngine';
import { ConfirmationCards } from './ConfirmationCards';
import { AIStatusIndicator, useAIStatus } from './AIStatusIndicator';

// Import types and hooks
import type { 
  RunOfShowContent, 
  ProcessStep, 
  Stakeholder,
  ConversationState,
  ConversationMessage,
  DataConfirmation,
  ProcessOptimizationSuggestion
} from '../../types';
import { UserProfileWithExperience } from '../../hooks/useRunOfShowExperience';

// =============================================================================
// INTERFACES
// =============================================================================

interface ConversationalWorkflowBuilderProps {
  /** User profile for personalization */
  userProfile?: UserProfileWithExperience;
  
  /** Initial process name if provided */
  initialProcessName?: string;
  
  /** Callback when Run of Show is completed */
  onComplete: (runOfShow: RunOfShowContent) => void;
  
  /** Callback to save progress */
  onSaveProgress?: (partialRunOfShow: Partial<RunOfShowContent>) => void;
  
  /** Navigation callbacks */
  onNext: () => void;
  onPrevious: () => void;
  
  /** Testing/demo mode */
  demoMode?: boolean;
}

export type ConversationStage = 'DISCOVERY' | 'STEPS' | 'DETAILS' | 'VALIDATION' | 'COMPLETE';

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function ConversationalWorkflowBuilder({
  userProfile,
  initialProcessName,
  onComplete,
  onSaveProgress,
  onNext,
  onPrevious,
  demoMode = false
}: ConversationalWorkflowBuilderProps) {
  // =============================================================================
  // STATE MANAGEMENT
  // =============================================================================
  
  const [conversationState, setConversationState] = useState<ConversationStage>('DISCOVERY');
  const [conversationHistory, setConversationHistory] = useState<ConversationMessage[]>([]);
  const [extractedData, setExtractedData] = useState<Partial<RunOfShowContent>>({});
  const [pendingConfirmations, setPendingConfirmations] = useState<DataConfirmation[]>([]);
  const [optimizationSuggestions, setOptimizationSuggestions] = useState<ProcessOptimizationSuggestion[]>([]);
  const [isProcessingResponse, setIsProcessingResponse] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  
  // AI Status tracking
  const aiStatus = useAIStatus(30000); // Check every 30 seconds
  
  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================
  
  const conversationProgress = useMemo(() => {
    const stageProgress = {
      'DISCOVERY': 20,
      'STEPS': 50,
      'DETAILS': 80,
      'VALIDATION': 95,
      'COMPLETE': 100
    };
    return stageProgress[conversationState];
  }, [conversationState]);
  
  const totalStepsDiscovered = useMemo(() => {
    return extractedData.workflow?.steps?.length || 0;
  }, [extractedData.workflow?.steps]);
  
  const totalStakeholders = useMemo(() => {
    return extractedData.stakeholders?.length || 0;
  }, [extractedData.stakeholders]);
  
  const isReadyForCompletion = useMemo(() => {
    return (
      extractedData.overview?.title &&
      extractedData.overview?.description &&
      extractedData.overview?.objective &&
      totalStepsDiscovered >= 3 &&
      totalStakeholders >= 2
    );
  }, [extractedData, totalStepsDiscovered, totalStakeholders]);
  
  // =============================================================================
  // CONVERSATION MANAGEMENT
  // =============================================================================
  
  const addMessage = useCallback((message: ConversationMessage) => {
    setConversationHistory(prev => [...prev, {
      ...message,
      timestamp: new Date()
    }]);
  }, []);
  
  const handleUserResponse = useCallback(async (userInput: string) => {
    // Add user message to history
    addMessage({
      role: 'USER',
      content: userInput,
      timestamp: new Date()
    });
    
    setIsProcessingResponse(true);
    
    try {
      // Process the response through the data extraction engine
      const result = await DataExtractionEngine.processUserResponse({
        userInput,
        conversationHistory,
        currentStage: conversationState,
        extractedData,
        userProfile
      });
      
      // Update extracted data
      if (result.extractedData) {
        setExtractedData(prev => ({
          ...prev,
          ...result.extractedData
        }));
      }
      
      // Add pending confirmations
      if (result.confirmations) {
        setPendingConfirmations(prev => [...prev, ...result.confirmations]);
      }
      
      // Add assistant response
      if (result.assistantResponse) {
        addMessage({
          role: 'ASSISTANT',
          content: result.assistantResponse,
          timestamp: new Date(),
          extractedData: result.extractedData
        });
        setCurrentQuestion(result.assistantResponse);
      }
      
      // Update conversation stage if needed
      if (result.nextStage && result.nextStage !== conversationState) {
        setConversationState(result.nextStage);
      }
      
      // Handle optimization suggestions
      if (result.optimizationSuggestions) {
        setOptimizationSuggestions(prev => [...prev, ...result.optimizationSuggestions]);
      }
      
    } catch (error) {
      console.error('Error processing user response:', error);
      addMessage({
        role: 'ASSISTANT',
        content: "I'm having trouble processing that response. Could you please rephrase or provide a bit more detail?",
        timestamp: new Date()
      });
    } finally {
      setIsProcessingResponse(false);
    }
  }, [conversationHistory, conversationState, extractedData, userProfile, addMessage]);
  
  // =============================================================================
  // CONFIRMATION HANDLING
  // =============================================================================
  
  const handleConfirmData = useCallback((confirmationId: string, confirmed: boolean, updatedData?: any) => {
    if (confirmed) {
      // Apply the confirmed data
      if (updatedData) {
        setExtractedData(prev => ({
          ...prev,
          ...updatedData
        }));
      }
    }
    
    // Remove from pending confirmations
    setPendingConfirmations(prev => 
      prev.filter(conf => conf.id !== confirmationId)
    );
  }, []);
  
  // =============================================================================
  // WORKFLOW COMPLETION
  // =============================================================================
  
  const handleCompleteWorkflow = useCallback(() => {
    if (!isReadyForCompletion) {
      console.warn('Workflow not ready for completion');
      return;
    }
    
    // Construct final Run of Show content
    const finalRunOfShow: RunOfShowContent = {
      metadata: {
        version: '1.0',
        createdWith: 'BUILDER',
        complexityLevel: totalStepsDiscovered > 8 ? 'ADVANCED' : totalStepsDiscovered > 5 ? 'INTERMEDIATE' : 'BASIC',
        tags: extractedData.metadata?.tags || []
      },
      overview: extractedData.overview!,
      stakeholders: extractedData.stakeholders || [],
      workflow: extractedData.workflow || { steps: [], connections: [] },
      timeline: extractedData.timeline || { 
        estimatedDuration: 0, 
        dependencies: [], 
        milestones: [] 
      },
      quality: extractedData.quality || { 
        successCriteria: [], 
        checkpoints: [], 
        riskFactors: [] 
      },
      resources: extractedData.resources || { 
        templates: [], 
        tools: [], 
        references: [] 
      },
      troubleshooting: extractedData.troubleshooting || { 
        commonIssues: [], 
        solutions: [], 
        escalationPaths: [] 
      }
    };
    
    setConversationState('COMPLETE');
    onComplete(finalRunOfShow);
  }, [isReadyForCompletion, totalStepsDiscovered, extractedData, onComplete]);
  
  // =============================================================================
  // INITIALIZATION
  // =============================================================================
  
  useEffect(() => {
    if (initialProcessName) {
      // Start with initial process context
      addMessage({
        role: 'SYSTEM',
        content: `Starting Run of Show creation for: ${initialProcessName}`,
        timestamp: new Date()
      });
    }
    
    // Add welcome message
    const welcomeMessage = userProfile?.industry 
      ? `Hi! I'm here to help you document your ${initialProcessName || 'business process'}. As a ${userProfile.industry} professional, I'll ask questions that are relevant to your industry. Let's start simple - tell me about the process you want to document. What's the main thing you're trying to accomplish?`
      : `Hi! I'm here to help you document your ${initialProcessName || 'business process'}. Let's start simple - tell me about the process you want to document. What's the main thing you're trying to accomplish?`;
    
    addMessage({
      role: 'ASSISTANT',
      content: welcomeMessage,
      timestamp: new Date()
    });
    
    setCurrentQuestion(welcomeMessage);
  }, [initialProcessName, userProfile, addMessage]);
  
  // Auto-save progress
  useEffect(() => {
    if (onSaveProgress && Object.keys(extractedData).length > 0) {
      const timeout = setTimeout(() => {
        onSaveProgress(extractedData);
      }, 2000); // Save after 2 seconds of inactivity
      
      return () => clearTimeout(timeout);
    }
  }, [extractedData, onSaveProgress]);
  
  // =============================================================================
  // RENDER
  // =============================================================================
  
  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-blue-600" />
              Run of Show Builder
            </h1>
            <p className="text-sm text-gray-600">
              Creating comprehensive process documentation through conversation
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* AI Status Indicator */}
            <AIStatusIndicator 
              compact={true} 
              checkInterval={30000}
              onStatusChange={(status) => {
                if (status === 'error') {
                  console.warn('AI service unavailable - falling back to manual mode');
                }
              }}
            />
            
            <div className="text-right">
              <div className="text-sm text-gray-600">Progress</div>
              <div className="flex items-center gap-2">
                <Progress value={conversationProgress} className="w-32" />
                <span className="text-sm font-medium text-gray-900">{conversationProgress}%</span>
              </div>
            </div>
            
            {demoMode && (
              <Badge variant="secondary" className="bg-purple-100 text-purple-800">
                Demo Mode
              </Badge>
            )}
          </div>
        </div>
      </div>
      
      {/* AI Status Alert (only shows when there's an issue) */}
      {aiStatus.status === 'error' && (
        <div className="px-6 py-3 bg-red-50 border-b border-red-200">
          <AIStatusIndicator 
            compact={false} 
            showDetails={false}
            checkInterval={30000}
          />
        </div>
      )}
      
      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Conversation Panel */}
        <div className="w-1/2 flex flex-col border-r border-gray-200">
          {/* Conversation Area */}
          <div className="flex-1 overflow-hidden">
            <ChatInterface
              messages={conversationHistory}
              onSendMessage={handleUserResponse}
              isProcessing={isProcessingResponse}
              currentStage={conversationState}
              placeholder="Type your response here..."
            />
          </div>
          
          {/* Confirmation Cards */}
          {pendingConfirmations.length > 0 && (
            <div className="border-t border-gray-200 p-4">
              <ConfirmationCards
                confirmations={pendingConfirmations}
                onConfirm={handleConfirmData}
              />
            </div>
          )}
          
          {/* Optimization Suggestions */}
          {optimizationSuggestions.length > 0 && (
            <div className="border-t border-gray-200 p-4 bg-blue-50">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-blue-900">Process Optimization Suggestions</h3>
              </div>
              <div className="space-y-2">
                {optimizationSuggestions.slice(-2).map((suggestion, index) => (
                  <div key={index} className="p-3 bg-white rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-800">{suggestion.suggestion}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* Visual Builder Panel */}
        <div className="w-1/2 flex flex-col bg-white">
          {/* Stats Bar */}
          <div className="border-b border-gray-200 px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <Workflow className="w-5 h-5" />
                Live Workflow Preview
              </h2>
              
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  {totalStepsDiscovered} steps
                </div>
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {totalStakeholders} roles
                </div>
                {extractedData.overview?.estimatedDuration && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {Math.round(extractedData.overview.estimatedDuration / 60)}h
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Live Workflow */}
          <div className="flex-1 overflow-hidden">
            <LiveWorkflowPreview
              runOfShowData={extractedData}
              conversationStage={conversationState}
            />
          </div>
        </div>
      </div>
      
      {/* Footer Actions */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <Button onClick={onPrevious} variant="outline">
            ← Previous
          </Button>
          
          <div className="flex items-center gap-3">
            {conversationState === 'COMPLETE' ? (
              <Button onClick={onNext} className="bg-green-600 hover:bg-green-700">
                <CheckCircle className="w-4 h-4 mr-2" />
                Complete Run of Show
              </Button>
            ) : isReadyForCompletion ? (
              <Button onClick={handleCompleteWorkflow} className="bg-blue-600 hover:bg-blue-700">
                <ArrowRight className="w-4 h-4 mr-2" />
                Finish & Review
              </Button>
            ) : (
              <div className="text-sm text-gray-600 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Continue the conversation to build your workflow
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}