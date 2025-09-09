/**
 * Template Data Structure for Playbook Creation
 * Maps different playbook types to their metadata, questions, and recommendations
 */

export interface PlaybookTemplate {
  id: string
  name: string
  description: string
  icon: string
  estimatedTime: number // in minutes
  category: 'strategy' | 'operations' | 'compliance' | 'transformation' | 'management'
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  industries: string[] // Which industries this template is relevant for
  roles: string[] // Which roles this template is relevant for
  organizationSizes: ('startup' | 'smb' | 'enterprise')[]
  techComfortRequired: number // 1-10 scale
  tags: string[]
  questions?: {
    initial?: string[] // Override initial questions for this template
    focus?: string[] // Focus areas for AI-generated questions
  }
  outcomes: string[] // What users will achieve
  prerequisites?: string[] // What they need before starting
}

export const playbookTemplates: PlaybookTemplate[] = [
  // Healthcare Templates
  {
    id: 'healthcare-strategy',
    name: 'Healthcare Strategy Playbook',
    description: 'Comprehensive strategy for healthcare operations, patient care optimization, and regulatory compliance.',
    icon: '🏥',
    estimatedTime: 15,
    category: 'strategy',
    difficulty: 'advanced',
    industries: ['Healthcare'],
    roles: ['Executive Leadership', 'Strategic Planning'],
    organizationSizes: ['smb', 'enterprise'],
    techComfortRequired: 5,
    tags: ['strategy', 'compliance', 'patient-care', 'operations'],
    questions: {
      focus: ['patient outcomes', 'regulatory compliance', 'operational efficiency', 'technology integration']
    },
    outcomes: [
      'Complete healthcare strategy document',
      'Compliance roadmap',
      'Patient care optimization plan',
      'Technology integration strategy'
    ],
    prerequisites: [
      'Understanding of current operations',
      'Access to compliance requirements',
      'Stakeholder alignment'
    ]
  },
  {
    id: 'patient-care',
    name: 'Patient Care Management Playbook',
    description: 'Streamline patient workflows, improve care coordination, and ensure quality standards.',
    icon: '👩‍⚕️',
    estimatedTime: 12,
    category: 'operations',
    difficulty: 'intermediate',
    industries: ['Healthcare'],
    roles: ['Department Manager', 'Clinical Operations', 'Nursing Leadership'],
    organizationSizes: ['startup', 'smb', 'enterprise'],
    techComfortRequired: 4,
    tags: ['patient-care', 'workflows', 'quality', 'coordination'],
    questions: {
      focus: ['care workflows', 'staff coordination', 'quality metrics', 'patient satisfaction']
    },
    outcomes: [
      'Optimized patient care workflows',
      'Care coordination protocols',
      'Quality assurance framework',
      'Staff training guidelines'
    ]
  },
  {
    id: 'compliance-management',
    name: 'Healthcare Compliance Management',
    description: 'Navigate healthcare regulations, ensure HIPAA compliance, and manage audit requirements.',
    icon: '📋',
    estimatedTime: 18,
    category: 'compliance',
    difficulty: 'advanced',
    industries: ['Healthcare'],
    roles: ['Compliance Officer', 'Risk Management', 'Executive Leadership'],
    organizationSizes: ['smb', 'enterprise'],
    techComfortRequired: 6,
    tags: ['compliance', 'HIPAA', 'regulations', 'audit'],
    questions: {
      focus: ['regulatory requirements', 'data privacy', 'audit preparation', 'risk assessment']
    },
    outcomes: [
      'Compliance checklist and roadmap',
      'HIPAA compliance documentation',
      'Audit preparation materials',
      'Risk mitigation strategies'
    ]
  },

  // Technology Templates
  {
    id: 'ai-implementation',
    name: 'AI Implementation Playbook',
    description: 'Guide your organization through digital transformation with AI integration strategies.',
    icon: '🤖',
    estimatedTime: 20,
    category: 'transformation',
    difficulty: 'advanced',
    industries: ['Technology', 'Finance', 'Manufacturing'],
    roles: ['Executive Leadership', 'CTO', 'Innovation Lead'],
    organizationSizes: ['smb', 'enterprise'],
    techComfortRequired: 7,
    tags: ['AI', 'digital-transformation', 'innovation', 'technology'],
    questions: {
      initial: ['welcome', 'primary_concern', 'technical_readiness'],
      focus: ['AI readiness', 'data infrastructure', 'change management', 'ROI metrics']
    },
    outcomes: [
      'AI implementation roadmap',
      'Technology architecture plan',
      'Change management strategy',
      'Success metrics framework'
    ],
    prerequisites: [
      'Executive buy-in',
      'Budget allocation',
      'Technical team availability'
    ]
  },
  {
    id: 'software-dev',
    name: 'Software Development Playbook',
    description: 'Structure your development processes, sprint planning, and team coordination.',
    icon: '💻',
    estimatedTime: 15,
    category: 'operations',
    difficulty: 'intermediate',
    industries: ['Technology'],
    roles: ['Project Manager', 'Engineering Manager', 'Scrum Master'],
    organizationSizes: ['startup', 'smb', 'enterprise'],
    techComfortRequired: 6,
    tags: ['development', 'agile', 'DevOps', 'team-management'],
    questions: {
      focus: ['development methodology', 'team structure', 'deployment processes', 'quality assurance']
    },
    outcomes: [
      'Development process documentation',
      'Sprint planning templates',
      'Team coordination protocols',
      'CI/CD pipeline design'
    ]
  },
  {
    id: 'digital-transformation',
    name: 'Digital Transformation Strategy',
    description: 'Lead your organization through comprehensive digital transformation.',
    icon: '🚀',
    estimatedTime: 25,
    category: 'transformation',
    difficulty: 'advanced',
    industries: ['Technology', 'Finance', 'Retail', 'Manufacturing'],
    roles: ['Executive Leadership', 'Digital Transformation Lead'],
    organizationSizes: ['smb', 'enterprise'],
    techComfortRequired: 6,
    tags: ['transformation', 'strategy', 'innovation', 'change-management'],
    questions: {
      focus: ['current state assessment', 'digital maturity', 'transformation goals', 'change readiness']
    },
    outcomes: [
      'Digital transformation roadmap',
      'Technology stack recommendations',
      'Change management plan',
      'Success metrics and KPIs'
    ]
  },

  // Non-profit Templates
  {
    id: 'nonprofit-strategy',
    name: 'Nonprofit Strategic Plan',
    description: 'Develop comprehensive strategies for fundraising, program management, and community impact.',
    icon: '💝',
    estimatedTime: 18,
    category: 'strategy',
    difficulty: 'intermediate',
    industries: ['Non-Profit'],
    roles: ['Executive Leadership', 'Board Members', 'Program Directors'],
    organizationSizes: ['startup', 'smb'],
    techComfortRequired: 4,
    tags: ['strategy', 'fundraising', 'impact', 'governance'],
    questions: {
      focus: ['mission alignment', 'funding strategies', 'program effectiveness', 'community impact']
    },
    outcomes: [
      'Strategic plan document',
      'Fundraising strategy',
      'Program evaluation framework',
      'Impact measurement tools'
    ]
  },
  {
    id: 'fundraising',
    name: 'Fundraising Operations Playbook',
    description: 'Organize donor outreach, grant applications, and fundraising campaign management.',
    icon: '💰',
    estimatedTime: 12,
    category: 'operations',
    difficulty: 'beginner',
    industries: ['Non-Profit'],
    roles: ['Development Director', 'Fundraising Manager', 'Grant Writer'],
    organizationSizes: ['startup', 'smb'],
    techComfortRequired: 3,
    tags: ['fundraising', 'donors', 'grants', 'campaigns'],
    questions: {
      focus: ['donor segments', 'fundraising goals', 'grant opportunities', 'campaign planning']
    },
    outcomes: [
      'Fundraising plan and calendar',
      'Donor engagement strategy',
      'Grant application templates',
      'Campaign materials framework'
    ]
  },
  {
    id: 'volunteer-management',
    name: 'Volunteer Management System',
    description: 'Build effective volunteer recruitment, training, and retention programs.',
    icon: '🤝',
    estimatedTime: 10,
    category: 'management',
    difficulty: 'beginner',
    industries: ['Non-Profit'],
    roles: ['Volunteer Coordinator', 'Program Manager'],
    organizationSizes: ['startup', 'smb'],
    techComfortRequired: 3,
    tags: ['volunteers', 'recruitment', 'training', 'retention'],
    questions: {
      focus: ['volunteer needs', 'recruitment channels', 'training requirements', 'recognition programs']
    },
    outcomes: [
      'Volunteer management handbook',
      'Recruitment strategy',
      'Training curriculum',
      'Recognition program design'
    ]
  },

  // Startup Templates
  {
    id: 'startup-growth',
    name: 'Startup Growth Playbook',
    description: 'Plan your scaling strategy, team building, and operational processes for growth.',
    icon: '🚀',
    estimatedTime: 10,
    category: 'strategy',
    difficulty: 'intermediate',
    industries: ['Technology', 'Retail', 'Services'],
    roles: ['Founder', 'CEO', 'COO'],
    organizationSizes: ['startup'],
    techComfortRequired: 5,
    tags: ['growth', 'scaling', 'startup', 'operations'],
    questions: {
      focus: ['growth metrics', 'scaling challenges', 'team expansion', 'operational efficiency']
    },
    outcomes: [
      'Growth strategy document',
      'Scaling roadmap',
      'Hiring plan',
      'Operational playbook'
    ]
  },
  {
    id: 'product-launch',
    name: 'Product Launch Strategy',
    description: 'Plan and execute successful product launches with go-to-market strategies.',
    icon: '🎯',
    estimatedTime: 14,
    category: 'strategy',
    difficulty: 'intermediate',
    industries: ['Technology', 'Retail', 'Manufacturing'],
    roles: ['Product Manager', 'Marketing Lead', 'Founder'],
    organizationSizes: ['startup', 'smb'],
    techComfortRequired: 5,
    tags: ['product', 'launch', 'marketing', 'go-to-market'],
    questions: {
      focus: ['target market', 'value proposition', 'launch timeline', 'success metrics']
    },
    outcomes: [
      'Product launch plan',
      'Go-to-market strategy',
      'Marketing campaign framework',
      'Success metrics dashboard'
    ]
  },
  {
    id: 'funding-strategy',
    name: 'Funding & Investment Playbook',
    description: 'Prepare for fundraising rounds, investor relations, and financial planning.',
    icon: '💎',
    estimatedTime: 16,
    category: 'strategy',
    difficulty: 'advanced',
    industries: ['Technology', 'Biotech', 'Services'],
    roles: ['Founder', 'CEO', 'CFO'],
    organizationSizes: ['startup'],
    techComfortRequired: 6,
    tags: ['funding', 'investment', 'pitch', 'financial-planning'],
    questions: {
      focus: ['funding needs', 'investor targets', 'business metrics', 'growth projections']
    },
    outcomes: [
      'Investor pitch deck',
      'Financial projections',
      'Fundraising timeline',
      'Due diligence preparation'
    ]
  },

  // Enterprise Templates
  {
    id: 'enterprise-process',
    name: 'Enterprise Process Optimization',
    description: 'Standardize operations, improve efficiency, and manage complex organizational workflows.',
    icon: '🏢',
    estimatedTime: 18,
    category: 'operations',
    difficulty: 'advanced',
    industries: ['Manufacturing', 'Finance', 'Retail'],
    roles: ['COO', 'Operations Director', 'Process Manager'],
    organizationSizes: ['enterprise'],
    techComfortRequired: 6,
    tags: ['process', 'efficiency', 'standardization', 'workflows'],
    questions: {
      focus: ['current processes', 'bottlenecks', 'automation opportunities', 'performance metrics']
    },
    outcomes: [
      'Process optimization roadmap',
      'Standard operating procedures',
      'Automation strategy',
      'Performance dashboards'
    ]
  },
  {
    id: 'change-management',
    name: 'Enterprise Change Management',
    description: 'Lead large-scale organizational changes with structured change management.',
    icon: '🔄',
    estimatedTime: 20,
    category: 'management',
    difficulty: 'advanced',
    industries: ['All'],
    roles: ['Executive Leadership', 'Change Manager', 'HR Director'],
    organizationSizes: ['enterprise'],
    techComfortRequired: 5,
    tags: ['change', 'transformation', 'leadership', 'culture'],
    questions: {
      focus: ['change drivers', 'stakeholder impact', 'resistance factors', 'communication strategy']
    },
    outcomes: [
      'Change management plan',
      'Stakeholder engagement strategy',
      'Communication framework',
      'Training and adoption plan'
    ]
  },

  // General Templates
  {
    id: 'team-collaboration',
    name: 'Team Collaboration Playbook',
    description: 'Improve team communication, project coordination, and workflow efficiency.',
    icon: '🤝',
    estimatedTime: 12,
    category: 'management',
    difficulty: 'beginner',
    industries: ['All'],
    roles: ['Team Lead', 'Project Manager', 'Department Manager'],
    organizationSizes: ['startup', 'smb', 'enterprise'],
    techComfortRequired: 4,
    tags: ['collaboration', 'teamwork', 'communication', 'productivity'],
    questions: {
      focus: ['team dynamics', 'communication channels', 'collaboration tools', 'workflow optimization']
    },
    outcomes: [
      'Team collaboration guidelines',
      'Communication protocols',
      'Tool selection guide',
      'Workflow documentation'
    ]
  },
  {
    id: 'remote-work',
    name: 'Remote Work Excellence',
    description: 'Build effective remote work policies, tools, and culture.',
    icon: '🏠',
    estimatedTime: 10,
    category: 'management',
    difficulty: 'beginner',
    industries: ['All'],
    roles: ['HR Manager', 'Team Lead', 'Operations Manager'],
    organizationSizes: ['startup', 'smb', 'enterprise'],
    techComfortRequired: 5,
    tags: ['remote', 'hybrid', 'culture', 'productivity'],
    questions: {
      focus: ['remote work policies', 'collaboration tools', 'culture building', 'performance management']
    },
    outcomes: [
      'Remote work policy document',
      'Tool stack recommendations',
      'Culture building initiatives',
      'Performance management framework'
    ]
  },
  {
    id: 'customer-success',
    name: 'Customer Success Strategy',
    description: 'Build customer-centric processes for retention and growth.',
    icon: '⭐',
    estimatedTime: 14,
    category: 'operations',
    difficulty: 'intermediate',
    industries: ['Technology', 'Services', 'Retail'],
    roles: ['Customer Success Manager', 'Support Lead', 'Account Manager'],
    organizationSizes: ['startup', 'smb', 'enterprise'],
    techComfortRequired: 5,
    tags: ['customer', 'retention', 'satisfaction', 'growth'],
    questions: {
      focus: ['customer segments', 'success metrics', 'retention strategies', 'growth opportunities']
    },
    outcomes: [
      'Customer success playbook',
      'Segmentation strategy',
      'Retention programs',
      'Growth planning framework'
    ]
  }
]

// Helper function to get templates by criteria
export function getTemplatesByIndustry(industry: string): PlaybookTemplate[] {
  return playbookTemplates.filter(template => 
    template.industries.includes(industry) || template.industries.includes('All')
  )
}

export function getTemplatesByRole(role: string): PlaybookTemplate[] {
  return playbookTemplates.filter(template =>
    template.roles.includes(role) || template.roles.includes('All')
  )
}

export function getTemplatesByOrgSize(size: 'startup' | 'smb' | 'enterprise'): PlaybookTemplate[] {
  return playbookTemplates.filter(template =>
    template.organizationSizes.includes(size)
  )
}

export function getTemplateById(id: string): PlaybookTemplate | undefined {
  return playbookTemplates.find(template => template.id === id)
}

export function getTemplatesByTechComfort(level: number): PlaybookTemplate[] {
  return playbookTemplates.filter(template => template.techComfortRequired <= level)
}