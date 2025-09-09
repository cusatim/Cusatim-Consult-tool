export interface Question {
  id: string
  text: string
  description?: string
  type: "single-choice" | "multi-select" | "scale" | "text" | "textarea"
  options?: string[]
  required?: boolean
  placeholder?: string
  tooltip?: string
  impact?: string
  routes?: Record<string, string[]>
  min?: number
  max?: number
  scaleLabels?: [string, string]
}

export const questions: Record<string, Question> = {
  welcome: {
    id: "welcome",
    text: "What type of organization are you?",
    description: "This helps us tailor the playbook to your specific context and needs.",
    type: "single-choice",
    options: [
      "Technology Company",
      "Healthcare Organization",
      "Financial Services",
      "Manufacturing",
      "Education Institution",
      "Government Agency",
      "Non-profit Organization",
      "Other",
    ],
    required: true,
    tooltip: "Different industries have unique AI implementation challenges and regulatory requirements.",
    impact: "This determines which industry-specific guidelines and compliance considerations will be included.",
    routes: {
      "Technology Company": ["primary_concern", "team_size"],
      "Healthcare Organization": ["primary_concern", "compliance_focus"],
      "Financial Services": ["primary_concern", "compliance_focus"],
      Manufacturing: ["primary_concern", "operational_focus"],
      "Education Institution": ["primary_concern", "stakeholder_focus"],
      "Government Agency": ["compliance_focus", "stakeholder_focus"],
      "Non-profit Organization": ["primary_concern", "budget_focus"],
      Other: ["primary_concern", "team_size"],
    },
  },

  primary_concern: {
    id: "primary_concern",
    text: "What is your primary concern about AI implementation?",
    description: "Understanding your main worry helps us prioritize the right sections in your playbook.",
    type: "single-choice",
    options: [
      "Data security and privacy",
      "Cost and ROI justification",
      "Team adoption and training",
      "Ethical implications",
      "Technical integration complexity",
      "Regulatory compliance",
    ],
    required: true,
    tooltip: "Your primary concern will determine which risk mitigation strategies we emphasize.",
    impact: "This shapes the risk assessment framework and mitigation strategies in your playbook.",
    routes: {
      "Data security and privacy": ["security_measures", "data_governance"],
      "Cost and ROI justification": ["budget_focus", "success_metrics"],
      "Team adoption and training": ["team_size", "training_approach"],
      "Ethical implications": ["ethics_framework", "stakeholder_focus"],
      "Technical integration complexity": ["technical_readiness", "integration_scope"],
      "Regulatory compliance": ["compliance_focus", "audit_requirements"],
    },
  },

  team_size: {
    id: "team_size",
    text: "How large is your team or organization?",
    type: "single-choice",
    options: ["1-10 people", "11-50 people", "51-200 people", "201-1000 people", "1000+ people"],
    required: true,
    tooltip: "Team size affects governance structure, training approaches, and rollout strategies.",
    impact: "Determines the complexity of your change management and governance recommendations.",
  },

  compliance_focus: {
    id: "compliance_focus",
    text: "Which compliance frameworks apply to your organization?",
    description: "Select all that apply to ensure your playbook includes relevant compliance guidance.",
    type: "multi-select",
    options: [
      "GDPR (General Data Protection Regulation)",
      "HIPAA (Healthcare)",
      "SOX (Sarbanes-Oxley)",
      "PCI DSS (Payment Card Industry)",
      "ISO 27001",
      "SOC 2",
      "FERPA (Education)",
      "FedRAMP (Government)",
      "None of the above",
    ],
    tooltip: "Compliance requirements significantly impact AI implementation approaches and documentation needs.",
    impact: "Adds specific compliance checklists and audit trails to your implementation plan.",
  },

  operational_focus: {
    id: "operational_focus",
    text: "Which operational areas will AI impact most?",
    type: "multi-select",
    options: [
      "Production and Manufacturing",
      "Quality Control",
      "Supply Chain Management",
      "Predictive Maintenance",
      "Inventory Management",
      "Safety and Risk Management",
      "Customer Service",
      "Research and Development",
    ],
    tooltip: "Understanding operational impact helps prioritize use cases and integration points.",
    impact: "Focuses your playbook on relevant operational transformation strategies.",
  },

  stakeholder_focus: {
    id: "stakeholder_focus",
    text: "Who are your key stakeholders for AI initiatives?",
    type: "multi-select",
    options: [
      "Executive Leadership",
      "IT Department",
      "Data Science Team",
      "End Users/Employees",
      "Customers",
      "Regulatory Bodies",
      "Board of Directors",
      "External Partners",
      "Students (for education)",
      "Citizens (for government)",
    ],
    tooltip: "Stakeholder mapping is crucial for successful AI adoption and change management.",
    impact: "Creates targeted communication and engagement strategies for each stakeholder group.",
  },

  budget_focus: {
    id: "budget_focus",
    text: "What is your approximate budget range for AI implementation?",
    type: "single-choice",
    options: [
      "Under $10,000",
      "$10,000 - $50,000",
      "$50,000 - $200,000",
      "$200,000 - $1,000,000",
      "Over $1,000,000",
      "Budget not yet determined",
    ],
    tooltip: "Budget constraints help us recommend appropriate tools, vendors, and implementation approaches.",
    impact: "Tailors technology recommendations and implementation phases to your budget reality.",
  },

  security_measures: {
    id: "security_measures",
    text: "Rate your current data security maturity",
    description: "This helps us understand what security foundations are already in place.",
    type: "scale",
    min: 1,
    max: 10,
    scaleLabels: ["Basic security", "Enterprise-grade security"],
    required: true,
    tooltip: "Higher security maturity means we can focus on AI-specific security rather than foundational security.",
    impact: "Determines whether we include basic security setup or focus on advanced AI security measures.",
  },

  data_governance: {
    id: "data_governance",
    text: "Do you have existing data governance policies?",
    type: "single-choice",
    options: [
      "Yes, comprehensive policies",
      "Yes, basic policies",
      "Policies in development",
      "No formal policies",
      "Not sure",
    ],
    tooltip: "Existing data governance provides a foundation for AI governance frameworks.",
    impact: "Influences whether we build on existing governance or create new frameworks from scratch.",
  },

  success_metrics: {
    id: "success_metrics",
    text: "How do you typically measure project success?",
    type: "multi-select",
    options: [
      "Cost savings",
      "Revenue increase",
      "Efficiency improvements",
      "Customer satisfaction",
      "Employee productivity",
      "Risk reduction",
      "Innovation metrics",
      "Compliance adherence",
    ],
    tooltip: "Understanding your success metrics helps define appropriate KPIs for AI initiatives.",
    impact: "Creates a measurement framework aligned with your existing success criteria.",
  },

  training_approach: {
    id: "training_approach",
    text: "What is your preferred approach to team training?",
    type: "single-choice",
    options: [
      "Formal classroom training",
      "Online self-paced learning",
      "Hands-on workshops",
      "Mentoring and coaching",
      "External consultants",
      "Mixed approach",
    ],
    tooltip: "Training preferences help us recommend the most effective learning strategies for your team.",
    impact: "Shapes the training and change management sections of your playbook.",
  },

  ethics_framework: {
    id: "ethics_framework",
    text: "How important are AI ethics considerations?",
    description: "This affects how much emphasis we place on ethical AI practices in your playbook.",
    type: "scale",
    min: 1,
    max: 10,
    scaleLabels: ["Nice to have", "Mission critical"],
    required: true,
    tooltip: "Higher importance means more detailed ethical frameworks and bias detection measures.",
    impact: "Determines the depth of ethical AI guidelines and bias mitigation strategies included.",
  },

  technical_readiness: {
    id: "technical_readiness",
    text: "Rate your technical infrastructure readiness for AI",
    type: "scale",
    min: 1,
    max: 10,
    scaleLabels: ["Basic infrastructure", "AI-ready infrastructure"],
    tooltip: "Technical readiness affects implementation timeline and infrastructure recommendations.",
    impact: "Influences whether we focus on infrastructure setup or advanced AI deployment strategies.",
  },

  integration_scope: {
    id: "integration_scope",
    text: "What is your planned integration scope?",
    type: "single-choice",
    options: [
      "Single department pilot",
      "Multiple department rollout",
      "Organization-wide implementation",
      "Customer-facing applications",
      "Partner/vendor integrations",
      "Not yet determined",
    ],
    tooltip: "Integration scope affects governance complexity and rollout strategies.",
    impact: "Determines the scale and complexity of your implementation roadmap.",
  },

  audit_requirements: {
    id: "audit_requirements",
    text: "Do you need audit trails for AI decisions?",
    type: "single-choice",
    options: [
      "Yes, comprehensive audit trails required",
      "Yes, basic logging sufficient",
      "Only for high-risk decisions",
      "No audit requirements",
      "Not sure",
    ],
    tooltip: "Audit requirements affect AI model selection and monitoring approaches.",
    impact: "Influences explainability requirements and monitoring framework recommendations.",
  },
}
