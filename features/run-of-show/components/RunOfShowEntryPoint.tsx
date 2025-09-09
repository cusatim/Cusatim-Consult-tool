/**
 * RunOfShowEntryPoint - Smart Entry Point Component
 * 
 * This component provides an intelligent entry point for Run of Show creation that
 * respects user experience level and provides choice between guided educational
 * flow vs. direct building. It implements Milestone 2.1.1 specifications.
 * 
 * Features:
 * - Detects first-time vs. experienced users
 * - Provides clear choice between guided and direct paths
 * - Educational value proposition display
 * - Company DNA integration for personalization
 * - Progressive disclosure of advanced features
 * - User preference tracking
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { 
  BookOpen, 
  Zap, 
  CheckCircle, 
  ArrowRight, 
  Users, 
  Clock, 
  Target,
  TrendingUp,
  Lightbulb,
  Play,
  MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import type { UserProfile } from '@prisma/client';
import type { RunOfShowContent } from '../types/index';
import { useRunOfShowExperience, UserProfileWithExperience } from '../hooks/useRunOfShowExperience';
import { RunOfShowStartingPath } from '@prisma/client';

// =============================================================================
// INTERFACES
// =============================================================================

interface RunOfShowEntryPointProps {
  /** User profile with Run of Show experience for experience detection */
  userProfile?: UserProfileWithExperience;
  
  /** Callback when user chooses guided flow */
  onStartGuided: () => void;
  
  /** Callback when user chooses direct building */
  onStartDirect: () => void;
  
  /** Callback when user chooses conversational AI builder */
  onStartConversational: () => void;
  
  /** Callback when user wants to see examples */
  onShowExamples?: () => void;
}

interface ComparisonFeature {
  feature: string;
  sop: boolean | string;
  projectPlan: boolean | string;
  runOfShow: boolean | string;
  highlight?: boolean;
}

interface ValueProposition {
  icon: React.ReactNode;
  title: string;
  description: string;
  benefit: string;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const COMPARISON_FEATURES: ComparisonFeature[] = [
  {
    feature: 'Visual Workflow Mapping',
    sop: false,
    projectPlan: 'Basic',
    runOfShow: 'Advanced',
    highlight: true
  },
  {
    feature: 'Stakeholder Assignment',
    sop: false,
    projectPlan: 'Basic',
    runOfShow: 'RACI Matrix',
    highlight: true
  },
  {
    feature: 'Step-by-Step Instructions',
    sop: true,
    projectPlan: false,
    runOfShow: true
  },
  {
    feature: 'Timeline & Dependencies',
    sop: false,
    projectPlan: true,
    runOfShow: 'Advanced',
    highlight: true
  },
  {
    feature: 'Quality Checkpoints',
    sop: false,
    projectPlan: false,
    runOfShow: 'Built-in',
    highlight: true
  },
  {
    feature: 'Resource Management',
    sop: false,
    projectPlan: 'Basic',
    runOfShow: 'Comprehensive'
  },
  {
    feature: 'Troubleshooting Guides',
    sop: false,
    projectPlan: false,
    runOfShow: 'AI-Powered',
    highlight: true
  },
  {
    feature: 'Professional Export',
    sop: 'Basic',
    projectPlan: 'Basic',
    runOfShow: 'Consulting-Grade',
    highlight: true
  }
];

const VALUE_PROPOSITIONS: ValueProposition[] = [
  {
    icon: <TrendingUp className="h-6 w-6 text-green-600" />,
    title: 'Save $50K+ vs. Consulting',
    description: 'Create professional process documentation that rivals $150K consulting deliverables',
    benefit: 'Cost Savings'
  },
  {
    icon: <Clock className="h-6 w-6 text-blue-600" />,
    title: '15 Minutes vs. 6 Months',
    description: 'Generate comprehensive workflow documentation in minutes, not months',
    benefit: 'Time Efficiency'
  },
  {
    icon: <Users className="h-6 w-6 text-purple-600" />,
    title: 'Team Clarity & Alignment',
    description: 'Visual stakeholder mapping ensures everyone knows their role and responsibilities',
    benefit: 'Organizational Alignment'
  },
  {
    icon: <Target className="h-6 w-6 text-orange-600" />,
    title: 'Higher Success Rates',
    description: 'Address the 70% strategy implementation failure rate with execution-focused documentation',
    benefit: 'Implementation Success'
  }
];

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function RunOfShowEntryPoint({
  userProfile,
  onStartGuided,
  onStartDirect,
  onStartConversational,
  onShowExamples
}: RunOfShowEntryPointProps) {
  const [showComparison, setShowComparison] = useState(false);
  const [showValueProps, setShowValueProps] = useState(false);
  
  // =============================================================================
  // EXPERIENCE TRACKING
  // =============================================================================
  
  const {
    isFirstTimeUser,
    hasExperience,
    totalCreated,
    totalPublished,
    expertiseLevel,
    preferredPath,
    hasCompletedEducational,
    actions
  } = useRunOfShowExperience(userProfile);
  
  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================
  
  const userIndustry = useMemo(() => {
    return userProfile?.industry || 'General';
  }, [userProfile]);
  
  const personalizedMessage = useMemo(() => {
    if (isFirstTimeUser) {
      return `Welcome! Let's create your first Run of Show. Based on your ${userIndustry} industry experience, this will be valuable for process documentation.`;
    } else if (totalCreated === 1) {
      return `Great to see you back! You've created 1 Run of Show. Ready to build another?`;
    } else {
      return `Welcome back, Run of Show expert! You've created ${totalCreated} process documents. Let's build another.`;
    }
  }, [isFirstTimeUser, totalCreated, userIndustry]);
  
  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================
  
  const handleStartGuided = useCallback(async () => {
    try {
      await actions.updatePreferredPath(RunOfShowStartingPath.GUIDED);
      onStartGuided();
    } catch (error) {
      console.error('Failed to update preferred path:', error);
      onStartGuided(); // Continue even if tracking fails
    }
  }, [onStartGuided, actions]);
  
  const handleStartDirect = useCallback(async () => {
    try {
      await actions.updatePreferredPath(RunOfShowStartingPath.DIRECT);
      onStartDirect();
    } catch (error) {
      console.error('Failed to update preferred path:', error);
      onStartDirect(); // Continue even if tracking fails
    }
  }, [onStartDirect, actions]);
  
  const handleStartConversational = useCallback(async () => {
    try {
      await actions.updatePreferredPath(RunOfShowStartingPath.CONVERSATIONAL);
      onStartConversational();
    } catch (error) {
      console.error('Failed to update preferred path:', error);
      onStartConversational(); // Continue even if tracking fails
    }
  }, [onStartConversational, actions]);
  
  const handleShowComparison = useCallback(() => {
    setShowComparison(true);
  }, []);
  
  const handleShowValueProps = useCallback(() => {
    setShowValueProps(true);
  }, []);
  
  // =============================================================================
  // RENDER HELPERS
  // =============================================================================
  
  const renderComparisonCell = (value: boolean | string) => {
    if (typeof value === 'boolean') {
      return value ? (
        <CheckCircle className="h-5 w-5 text-green-600 mx-auto" />
      ) : (
        <span className="text-gray-300 mx-auto block text-center">—</span>
      );
    }
    return <span className="text-center text-sm">{value}</span>;
  };
  
  const renderValueProposition = (vp: ValueProposition, index: number) => (
    <Card key={index} className="border-l-4 border-l-blue-500">
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0 mt-1">
            {vp.icon}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-gray-900">{vp.title}</h3>
              <Badge variant="outline" className="text-xs">
                {vp.benefit}
              </Badge>
            </div>
            <p className="text-sm text-gray-600">{vp.description}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
  
  // =============================================================================
  // MAIN RENDER
  // =============================================================================
  
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Create a Run of Show
        </h1>
        <p className="text-lg text-gray-600 mb-4">
          {personalizedMessage}
        </p>
        
        {/* Experience-based messaging */}
        {isFirstTimeUser && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <Lightbulb className="h-5 w-5 text-blue-600" />
              <span className="font-medium text-blue-900">What's a Run of Show?</span>
            </div>
            <p className="text-blue-800 text-sm mb-3">
              Think of it as an "SOP on steroids" - it maps your ENTIRE process with stakeholders, 
              timeline, and detailed steps. While consultants charge $5K+ for this, you'll create it in 15 minutes.
            </p>
            <div className="flex justify-center space-x-2">
              <Button 
                onClick={handleShowComparison} 
                variant="outline" 
                size="sm"
                className="border-blue-300 text-blue-700 hover:bg-blue-100"
              >
                Compare with SOPs & Project Plans
              </Button>
              <Button 
                onClick={handleShowValueProps} 
                variant="outline" 
                size="sm"
                className="border-blue-300 text-blue-700 hover:bg-blue-100"
              >
                Why This Matters
              </Button>
            </div>
          </div>
        )}
      </div>
      
      {/* Choice Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Guided Flow Card */}
        <Card className={`cursor-pointer transition-all hover:shadow-lg ${
          isFirstTimeUser ? 'ring-2 ring-blue-500 bg-blue-50' : ''
        }`}>
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-xl">
                  {isFirstTimeUser ? 'Guided Experience' : 'Guided Creation'}
                </CardTitle>
                {isFirstTimeUser && (
                  <Badge className="mt-1 bg-blue-600">Recommended</Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              {isFirstTimeUser 
                ? "Perfect for your first Run of Show! We'll walk you through each step with explanations and examples."
                : "Want guidance and best practices? We'll help you create a comprehensive process document."
              }
            </p>
            
            <div className="space-y-2 mb-6">
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Step-by-step guidance with explanations
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Industry-specific templates and examples
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Best practices from consulting frameworks
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Educational tooltips and context
              </div>
            </div>
            
            <div className="text-center">
              <Button onClick={handleStartGuided} size="lg" className="w-full">
                <Play className="h-5 w-5 mr-2" />
                {isFirstTimeUser ? 'Guide Me Through It' : 'Start with Guidance'}
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                Estimated time: 15-20 minutes
              </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Direct Building Card */}
        <Card className="cursor-pointer transition-all hover:shadow-lg">
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Zap className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-xl">
                  {hasExperience ? 'Quick Start' : 'I Know What I\'m Doing'}
                </CardTitle>
                {hasExperience && (
                  <Badge variant="outline" className="mt-1">Fast Track</Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              {hasExperience 
                ? "Jump straight to building. You know the drill - let's create something great!"
                : "Skip the explanations and build directly. You can always access help along the way."
              }
            </p>
            
            <div className="space-y-2 mb-6">
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Direct access to workflow builder
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Minimal friction and distractions
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Contextual help available on-demand
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Advanced features immediately available
              </div>
            </div>
            
            <div className="text-center">
              <Button onClick={handleStartDirect} variant="outline" size="lg" className="w-full">
                <ArrowRight className="h-5 w-5 mr-2" />
                Start Building Now
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                Estimated time: 10-15 minutes
              </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Conversational AI Card */}
        <Card className="cursor-pointer transition-all hover:shadow-lg border-purple-200 bg-purple-50">
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <MessageSquare className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <CardTitle className="text-xl">Chat with AI</CardTitle>
                <Badge className="mt-1 bg-purple-600">AI-Powered</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Have a natural conversation with Claude AI to build your Run of Show. Just describe your process and the AI will create the documentation in real-time.
            </p>
            
            <div className="space-y-2 mb-6">
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Natural language conversation
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                AI extracts structure from your description
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Real-time workflow visualization
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
                Smart follow-up questions
              </div>
            </div>
            
            <div className="text-center">
              <Button onClick={handleStartConversational} variant="outline" size="lg" className="w-full border-purple-300 text-purple-700 hover:bg-purple-100">
                <MessageSquare className="h-5 w-5 mr-2" />
                Start Conversation
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                Estimated time: 10-15 minutes
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Additional Options */}
      <div className="text-center space-y-3">
        <Separator />
        <div className="flex justify-center space-x-4">
          {onShowExamples && (
            <Button onClick={onShowExamples} variant="ghost" size="sm">
              View Examples
            </Button>
          )}
          <Button onClick={handleShowComparison} variant="ghost" size="sm">
            Compare Documentation Types
          </Button>
          <Button onClick={handleShowValueProps} variant="ghost" size="sm">
            Why Run of Shows Matter
          </Button>
        </div>
      </div>
      
      {/* Comparison Dialog */}
      <Dialog open={showComparison} onOpenChange={setShowComparison}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Run of Show vs. Traditional Documentation</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <p className="text-gray-600">
              See how Run of Shows compare to traditional SOPs and Project Plans:
            </p>
            
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 p-3 text-left font-semibold">Feature</th>
                    <th className="border border-gray-300 p-3 text-center font-semibold">SOP</th>
                    <th className="border border-gray-300 p-3 text-center font-semibold">Project Plan</th>
                    <th className="border border-gray-300 p-3 text-center font-semibold bg-blue-50">Run of Show</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_FEATURES.map((feature, index) => (
                    <tr key={index} className={feature.highlight ? 'bg-blue-25' : ''}>
                      <td className="border border-gray-300 p-3 font-medium">
                        {feature.feature}
                        {feature.highlight && (
                          <Badge className="ml-2 text-xs bg-blue-600">Key Advantage</Badge>
                        )}
                      </td>
                      <td className="border border-gray-300 p-3 text-center">
                        {renderComparisonCell(feature.sop)}
                      </td>
                      <td className="border border-gray-300 p-3 text-center">
                        {renderComparisonCell(feature.projectPlan)}
                      </td>
                      <td className="border border-gray-300 p-3 text-center bg-blue-50 font-medium">
                        {renderComparisonCell(feature.runOfShow)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Value Propositions Dialog */}
      <Dialog open={showValueProps} onOpenChange={setShowValueProps}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Why Run of Shows Transform Business Operations</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            <p className="text-gray-600">
              Run of Shows address critical gaps in traditional business process documentation:
            </p>
            
            <div className="grid gap-4">
              {VALUE_PROPOSITIONS.map(renderValueProposition)}
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-semibold text-green-900 mb-2">The Bottom Line</h3>
              <p className="text-green-800 text-sm">
                Instead of paying consultants $50K-$200K for process documentation that sits in folders, 
                create professional-grade Run of Shows that your team actually uses. Transform from 
                documentation consumers to strategic process creators.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default RunOfShowEntryPoint;