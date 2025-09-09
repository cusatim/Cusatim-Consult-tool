/**
 * ProcessSuggestions - Industry-Based Process Selection Component
 * 
 * This component provides process templates based on Company DNA (user's industry).
 * It implements Milestone 2.1.2 specifications for Process Selection Interface.
 * 
 * Features:
 * - Industry-specific process suggestions
 * - Complexity level filtering
 * - Estimated time and stakeholder counts
 * - Professional consulting-grade process templates
 * - Integration with Company DNA system
 * 
 * Created: January 2025
 * Last Updated: January 2025
 */

'use client';

import React, { useMemo, useState, useCallback } from 'react';
import { 
  Users, 
  Clock, 
  Target,
  TrendingUp,
  Shield,
  Rocket,
  Building2,
  Heart,
  GraduationCap,
  Briefcase,
  Factory,
  Stethoscope,
  Code,
  Palette,
  Gavel,
  Truck
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// =============================================================================
// INTERFACES
// =============================================================================

interface ProcessSuggestion {
  id: string;
  title: string;
  description: string;
  industries: string[];
  complexity: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
  estimatedTimeMinutes: number;
  stakeholderCount: number;
  icon: React.ElementType;
  category: string;
  templateSteps?: string[];
  suggestedStakeholders?: string[];
}

interface ProcessSuggestionsProps {
  /** User's industry from Company DNA */
  userIndustry?: string;
  
  /** User's role for additional context */
  userRole?: string;
  
  /** User's organization size */
  organizationSize?: string;
  
  /** Callback when user selects a process template */
  onSelectProcess: (suggestion: ProcessSuggestion) => void;
  
  /** Callback to create custom process */
  onCreateCustom: () => void;
  
  /** Navigation callbacks */
  onNext: () => void;
  onPrevious: () => void;
}

// =============================================================================
// PROCESS TEMPLATE LIBRARY
// =============================================================================

const PROCESS_TEMPLATES: ProcessSuggestion[] = [
  // Customer Success & Onboarding
  {
    id: 'customer-onboarding-basic',
    title: 'Customer Onboarding Process',
    description: 'Step-by-step workflow for bringing new customers into your platform or service.',
    industries: ['Technology', 'SaaS', 'E-commerce', 'Consulting', 'Financial Services'],
    complexity: 'BASIC',
    estimatedTimeMinutes: 15,
    stakeholderCount: 4,
    icon: Users,
    category: 'Customer Success',
    templateSteps: [
      'Welcome & Account Setup',
      'Initial Discovery Call',
      'Platform Training',
      'First Success Milestone',
      'Ongoing Support Handoff'
    ],
    suggestedStakeholders: ['Customer Success Manager', 'Sales Rep', 'Technical Support', 'Customer']
  },
  {
    id: 'enterprise-customer-onboarding',
    title: 'Enterprise Customer Onboarding',
    description: 'Comprehensive onboarding process for large enterprise clients with complex requirements.',
    industries: ['Technology', 'Consulting', 'Financial Services'],
    complexity: 'ADVANCED',
    estimatedTimeMinutes: 25,
    stakeholderCount: 8,
    icon: Building2,
    category: 'Customer Success',
    templateSteps: [
      'Stakeholder Mapping & Discovery',
      'Technical Integration Planning',
      'Pilot Program Setup',
      'Training & Change Management',
      'Go-Live & Success Metrics',
      'Executive Business Review'
    ],
    suggestedStakeholders: ['Account Manager', 'Customer Success Director', 'Technical Architect', 'Project Manager', 'Customer Executive Sponsor', 'IT Lead', 'End Users', 'Support Team']
  },

  // Employee Operations
  {
    id: 'employee-onboarding-standard',
    title: 'Employee Onboarding Workflow',
    description: 'Complete new hire onboarding process from offer acceptance to full productivity.',
    industries: ['All Industries'],
    complexity: 'BASIC',
    estimatedTimeMinutes: 20,
    stakeholderCount: 6,
    icon: GraduationCap,
    category: 'Human Resources',
    templateSteps: [
      'Pre-boarding Preparation',
      'First Day Welcome & Setup',
      'Role-Specific Training',
      'Team Integration',
      '30-60-90 Day Check-ins',
      'Performance Review Setup'
    ],
    suggestedStakeholders: ['HR Business Partner', 'Direct Manager', 'IT Support', 'Buddy/Mentor', 'New Employee', 'Department Head']
  },
  {
    id: 'remote-employee-onboarding',
    title: 'Remote Employee Onboarding',
    description: 'Specialized onboarding process for remote employees with focus on virtual engagement.',
    industries: ['Technology', 'Consulting', 'Media'],
    complexity: 'INTERMEDIATE',
    estimatedTimeMinutes: 18,
    stakeholderCount: 5,
    icon: Heart,
    category: 'Human Resources',
    templateSteps: [
      'Virtual Welcome Package',
      'Home Office Setup & Equipment',
      'Digital Tools Training',
      'Virtual Team Introductions',
      'Remote Work Guidelines',
      'Regular Check-in Schedule'
    ],
    suggestedStakeholders: ['HR Coordinator', 'Remote Work Manager', 'IT Support', 'Team Lead', 'New Remote Employee']
  },

  // Sales & Business Development
  {
    id: 'sales-handoff-process',
    title: 'Sales to Customer Success Handoff',
    description: 'Structured process for transitioning customers from sales to implementation and success.',
    industries: ['Technology', 'SaaS', 'Consulting', 'Financial Services'],
    complexity: 'INTERMEDIATE',
    estimatedTimeMinutes: 12,
    stakeholderCount: 5,
    icon: Target,
    category: 'Sales Operations',
    templateSteps: [
      'Deal Qualification Review',
      'Customer Requirements Documentation',
      'Handoff Meeting',
      'Implementation Planning',
      'Success Metrics Definition'
    ],
    suggestedStakeholders: ['Sales Representative', 'Customer Success Manager', 'Implementation Specialist', 'Customer', 'Sales Manager']
  },
  {
    id: 'enterprise-sales-process',
    title: 'Enterprise Sales Process',
    description: 'Complex B2B sales process for enterprise deals with multiple stakeholders and long cycles.',
    industries: ['Technology', 'Consulting', 'Manufacturing', 'Healthcare'],
    complexity: 'ADVANCED',
    estimatedTimeMinutes: 30,
    stakeholderCount: 10,
    icon: Briefcase,
    category: 'Sales Operations',
    templateSteps: [
      'Lead Qualification & Research',
      'Stakeholder Mapping',
      'Discovery & Needs Analysis',
      'Solution Design & Proposal',
      'Negotiation & Legal Review',
      'Contract Execution',
      'Implementation Handoff'
    ],
    suggestedStakeholders: ['Account Executive', 'Sales Engineer', 'Customer Executive', 'Procurement', 'Legal Counsel', 'Technical Decision Maker', 'End User Champion', 'Customer Success Director', 'Sales Manager', 'Implementation Manager']
  },

  // Product & Launch Management
  {
    id: 'product-launch-process',
    title: 'Product Launch Process',
    description: 'Cross-functional product launch workflow from planning to market delivery.',
    industries: ['Technology', 'Manufacturing', 'Consumer Goods', 'Healthcare'],
    complexity: 'ADVANCED',
    estimatedTimeMinutes: 35,
    stakeholderCount: 12,
    icon: Rocket,
    category: 'Product Management',
    templateSteps: [
      'Market Research & Validation',
      'Product Development & Testing',
      'Go-to-Market Strategy',
      'Marketing Campaign Development',
      'Sales Training & Enablement',
      'Launch Execution',
      'Post-Launch Analysis & Optimization'
    ],
    suggestedStakeholders: ['Product Manager', 'Marketing Director', 'Sales Director', 'Engineering Lead', 'Design Lead', 'Customer Success', 'Legal/Compliance', 'Supply Chain', 'Finance', 'Executive Sponsor', 'Customer Advisory Board', 'Support Team']
  },

  // Crisis & Risk Management
  {
    id: 'crisis-response-protocol',
    title: 'Crisis Response Protocol',
    description: 'Emergency response process for handling critical business incidents and crises.',
    industries: ['All Industries'],
    complexity: 'INTERMEDIATE',
    estimatedTimeMinutes: 22,
    stakeholderCount: 8,
    icon: Shield,
    category: 'Risk Management',
    templateSteps: [
      'Crisis Assessment & Classification',
      'Emergency Response Team Activation',
      'Initial Containment Actions',
      'Stakeholder Communication',
      'Resolution & Recovery',
      'Post-Crisis Review & Documentation'
    ],
    suggestedStakeholders: ['Crisis Manager', 'Executive Leadership', 'Communications Lead', 'Legal Counsel', 'IT Security', 'Operations Manager', 'HR Director', 'Customer Support Lead']
  },

  // Industry-Specific Templates
  {
    id: 'healthcare-patient-care-protocol',
    title: 'Patient Care Protocol',
    description: 'Healthcare-specific workflow for patient care from admission to discharge.',
    industries: ['Healthcare', 'Medical'],
    complexity: 'ADVANCED',
    estimatedTimeMinutes: 28,
    stakeholderCount: 9,
    icon: Stethoscope,
    category: 'Healthcare Operations',
    templateSteps: [
      'Patient Admission & Assessment',
      'Treatment Planning',
      'Care Coordination',
      'Progress Monitoring',
      'Discharge Planning',
      'Follow-up Care'
    ],
    suggestedStakeholders: ['Primary Physician', 'Nursing Staff', 'Care Coordinator', 'Pharmacist', 'Social Worker', 'Patient', 'Family/Caregiver', 'Insurance Coordinator', 'Quality Assurance']
  },
  {
    id: 'software-development-release',
    title: 'Software Release Process',
    description: 'End-to-end software development and release workflow with quality gates.',
    industries: ['Technology', 'Software'],
    complexity: 'INTERMEDIATE',
    estimatedTimeMinutes: 25,
    stakeholderCount: 7,
    icon: Code,
    category: 'Engineering',
    templateSteps: [
      'Feature Planning & Design',
      'Development & Code Review',
      'Testing & Quality Assurance',
      'Deployment & Release',
      'Monitoring & Rollback Plan',
      'Post-Release Support'
    ],
    suggestedStakeholders: ['Product Manager', 'Engineering Lead', 'Developer', 'QA Engineer', 'DevOps Engineer', 'Technical Writer', 'Support Engineer']
  },
  {
    id: 'manufacturing-quality-control',
    title: 'Manufacturing Quality Control',
    description: 'Quality control and assurance process for manufacturing operations.',
    industries: ['Manufacturing', 'Automotive', 'Aerospace'],
    complexity: 'INTERMEDIATE',
    estimatedTimeMinutes: 20,
    stakeholderCount: 6,
    icon: Factory,
    category: 'Manufacturing',
    templateSteps: [
      'Incoming Material Inspection',
      'Production Quality Monitoring',
      'In-Process Testing',
      'Final Product Inspection',
      'Quality Documentation',
      'Continuous Improvement'
    ],
    suggestedStakeholders: ['Quality Manager', 'Production Supervisor', 'Quality Inspector', 'Plant Engineer', 'Compliance Officer', 'Supply Chain Manager']
  }
];

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function getIndustryIcon(industry: string): React.ElementType {
  const iconMap: Record<string, React.ElementType> = {
    'Technology': Code,
    'SaaS': Rocket,
    'Healthcare': Stethoscope,
    'Manufacturing': Factory,
    'Financial Services': Building2,
    'Consulting': Briefcase,
    'E-commerce': Truck,
    'Media': Palette,
    'Legal': Gavel,
    'Education': GraduationCap
  };
  
  return iconMap[industry] || Building2;
}

function getComplexityColor(complexity: string): string {
  switch (complexity) {
    case 'BASIC': return 'bg-green-100 text-green-800';
    case 'INTERMEDIATE': return 'bg-yellow-100 text-yellow-800';
    case 'ADVANCED': return 'bg-red-100 text-red-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function ProcessSuggestions({
  userIndustry,
  userRole,
  organizationSize,
  onSelectProcess,
  onCreateCustom,
  onNext,
  onPrevious
}: ProcessSuggestionsProps) {
  const [selectedComplexity, setSelectedComplexity] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // =============================================================================
  // COMPUTED VALUES
  // =============================================================================

  const industryNormalized = userIndustry || 'All Industries';

  const suggestedProcesses = useMemo(() => {
    let filtered = PROCESS_TEMPLATES.filter(template => 
      template.industries.includes(industryNormalized) || 
      template.industries.includes('All Industries')
    );

    if (selectedComplexity) {
      filtered = filtered.filter(template => template.complexity === selectedComplexity);
    }

    if (selectedCategory) {
      filtered = filtered.filter(template => template.category === selectedCategory);
    }

    // Sort by relevance: exact industry match first, then general templates
    return filtered.sort((a, b) => {
      const aExactMatch = a.industries.includes(industryNormalized) && industryNormalized !== 'All Industries';
      const bExactMatch = b.industries.includes(industryNormalized) && industryNormalized !== 'All Industries';
      
      if (aExactMatch && !bExactMatch) return -1;
      if (!aExactMatch && bExactMatch) return 1;
      
      // Secondary sort by complexity (Basic first)
      const complexityOrder = { 'BASIC': 1, 'INTERMEDIATE': 2, 'ADVANCED': 3 };
      return complexityOrder[a.complexity] - complexityOrder[b.complexity];
    });
  }, [industryNormalized, selectedComplexity, selectedCategory]);

  const availableCategories = useMemo(() => {
    const categories = new Set(suggestedProcesses.map(p => p.category));
    return Array.from(categories).sort();
  }, [suggestedProcesses]);

  // =============================================================================
  // EVENT HANDLERS
  // =============================================================================

  const handleSelectProcess = useCallback((process: ProcessSuggestion) => {
    onSelectProcess(process);
  }, [onSelectProcess]);

  const handleComplexityFilter = useCallback((complexity: string) => {
    setSelectedComplexity(current => current === complexity ? null : complexity);
  }, []);

  const handleCategoryFilter = useCallback((category: string) => {
    setSelectedCategory(current => current === category ? null : category);
  }, []);

  // =============================================================================
  // RENDER
  // =============================================================================

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <h2 className="text-3xl font-bold text-gray-900">
          Choose Your Process Template
        </h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Get started quickly with industry-specific process templates tailored for {industryNormalized} organizations.
          Or create a custom process from scratch.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 justify-center">
        {/* Complexity Filter */}
        <div className="flex gap-2">
          <span className="text-sm font-medium text-gray-700 self-center">Complexity:</span>
          {['BASIC', 'INTERMEDIATE', 'ADVANCED'].map((complexity) => (
            <Button
              key={complexity}
              variant={selectedComplexity === complexity ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleComplexityFilter(complexity)}
            >
              {complexity.charAt(0) + complexity.slice(1).toLowerCase()}
            </Button>
          ))}
        </div>

        <Separator orientation="vertical" className="h-8" />

        {/* Category Filter */}
        <div className="flex gap-2 flex-wrap">
          <span className="text-sm font-medium text-gray-700 self-center">Category:</span>
          {availableCategories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleCategoryFilter(category)}
            >
              {category}
            </Button>
          ))}
        </div>
      </div>

      {/* Process Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Custom Process Option */}
        <Card className="border-2 border-dashed border-gray-300 hover:border-blue-500 transition-colors cursor-pointer group">
          <CardContent className="p-6 text-center space-y-4">
            <div className="w-16 h-16 mx-auto bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-200 transition-colors">
              <Palette className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Create Custom Process
              </h3>
              <p className="text-sm text-gray-600">
                Start with a blank canvas and build your process from scratch.
              </p>
            </div>
            <Button onClick={onCreateCustom} className="w-full">
              Start Custom Process
            </Button>
          </CardContent>
        </Card>

        {/* Template Options */}
        {suggestedProcesses.map((process) => {
          const IconComponent = process.icon;
          
          return (
            <Card key={process.id} className="hover:shadow-lg transition-shadow cursor-pointer group">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                    <IconComponent className="w-6 h-6 text-blue-600" />
                  </div>
                  <Badge className={getComplexityColor(process.complexity)}>
                    {process.complexity.toLowerCase()}
                  </Badge>
                </div>
                <CardTitle className="text-lg leading-tight">
                  {process.title}
                </CardTitle>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600 line-clamp-3">
                  {process.description}
                </p>
                
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {process.estimatedTimeMinutes}min
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {process.stakeholderCount} roles
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Badge variant="secondary" className="text-xs">
                    {process.category}
                  </Badge>
                </div>
                
                <Button 
                  onClick={() => handleSelectProcess(process)} 
                  className="w-full"
                >
                  Use This Template
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* No Results Message */}
      {suggestedProcesses.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <Target className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No templates match your filters
          </h3>
          <p className="text-gray-600 mb-4">
            Try adjusting your complexity or category filters, or create a custom process.
          </p>
          <Button onClick={() => { setSelectedComplexity(null); setSelectedCategory(null); }}>
            Clear Filters
          </Button>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between pt-8">
        <Button onClick={onPrevious} variant="outline">
          ← Previous
        </Button>
        <Button onClick={onNext}>
          Skip Templates →
        </Button>
      </div>
    </div>
  );
}