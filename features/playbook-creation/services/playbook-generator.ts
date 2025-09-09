import type { Answer, GeneratedPlaybook, PlaybookSection } from "../types"

export function generatePlaybook(answers: Record<string, Answer>): GeneratedPlaybook {
  const organizationType = (answers.welcome?.value as string) || "Organization"
  const primaryConcern = (answers.primary_concern?.value as string) || "AI Implementation"

  const sections: PlaybookSection[] = [
    generateExecutiveSummary(answers),
    generateImplementationStrategy(answers),
    generateRiskManagement(answers),
    generateTechnicalRequirements(answers),
    generateTrainingPlan(answers),
    generateGovernanceFramework(answers),
    generateSuccessMetrics(answers),
    generateNextSteps(answers),
  ]

  return {
    title: `AI Implementation Playbook for ${organizationType}`,
    sections,
    metadata: {
      organizationType,
      primaryConcern,
      generatedAt: new Date(),
    },
  }
}

function generateExecutiveSummary(answers: Record<string, Answer>): PlaybookSection {
  const organizationType = answers.welcome?.value as string
  const primaryConcern = answers.primary_concern?.value as string

  return {
    title: "Executive Summary",
    content: `This playbook provides a comprehensive roadmap for AI implementation at your ${organizationType}. Based on your primary concern of ${primaryConcern}, we've tailored recommendations to address your specific needs and organizational context.`,
    subsections: [
      {
        title: "Key Objectives",
        content:
          "Establish a foundation for responsible AI adoption while addressing regulatory requirements and organizational readiness.",
      },
      {
        title: "Expected Outcomes",
        content:
          "Improved operational efficiency, enhanced decision-making capabilities, and competitive advantage through strategic AI integration.",
      },
    ],
  }
}

function generateImplementationStrategy(answers: Record<string, Answer>): PlaybookSection {
  const integrationScope = answers.integration_scope?.value as string

  let strategyContent = "Your implementation strategy should focus on "

  switch (integrationScope) {
    case "Single department pilot":
      strategyContent +=
        "a controlled pilot program within one department to validate AI capabilities and build organizational confidence."
      break
    case "Cross-departmental initiative":
      strategyContent +=
        "coordinated deployment across multiple departments with strong change management and communication protocols."
      break
    case "Organization-wide rollout":
      strategyContent +=
        "comprehensive enterprise-wide deployment with robust governance, training, and support systems."
      break
    default:
      strategyContent += "a phased approach that allows for learning and adaptation at each stage."
  }

  return {
    title: "Implementation Strategy",
    content: strategyContent,
    subsections: [
      {
        title: "Phase 1: Foundation",
        content: "Establish governance framework, data readiness, and initial team training.",
      },
      {
        title: "Phase 2: Pilot Deployment",
        content: "Deploy AI solutions in controlled environment with continuous monitoring and feedback collection.",
      },
      {
        title: "Phase 3: Scale & Optimize",
        content: "Expand successful implementations while optimizing performance and addressing lessons learned.",
      },
    ],
  }
}

function generateRiskManagement(answers: Record<string, Answer>): PlaybookSection {
  const securityMeasures = answers.security_measures?.value as string[]
  const auditRequirements = answers.audit_requirements?.value as string[]

  let riskContent = "Your risk management approach should prioritize "

  if (securityMeasures?.includes("Data Encryption")) {
    riskContent += "robust data protection through encryption and secure data handling protocols. "
  }

  if (auditRequirements?.includes("GDPR Compliance")) {
    riskContent += "GDPR compliance with particular attention to data subject rights and privacy by design principles. "
  }

  return {
    title: "Risk Management & Compliance",
    content:
      riskContent || "Comprehensive risk assessment and mitigation strategies tailored to your regulatory environment.",
    subsections: [
      {
        title: "Data Privacy & Security",
        content:
          "Implement comprehensive data protection measures including encryption, access controls, and privacy by design principles.",
      },
      {
        title: "Regulatory Compliance",
        content:
          "Ensure adherence to applicable regulations through regular audits, documentation, and compliance monitoring.",
      },
    ],
  }
}

function generateTechnicalRequirements(answers: Record<string, Answer>): PlaybookSection {
  const technicalReadiness = answers.technical_readiness?.value as number

  let techContent = ""

  if (technicalReadiness <= 5) {
    techContent =
      "Significant infrastructure upgrades will be required, including cloud migration, data pipeline modernization, and security enhancements."
  } else {
    techContent =
      "Your existing infrastructure provides a solid foundation. Focus on AI-specific requirements like model deployment platforms and monitoring tools."
  }

  return {
    title: "Technical Requirements",
    content: techContent,
    subsections: [
      {
        title: "Infrastructure Needs",
        content: "Cloud computing resources, data storage solutions, and network security enhancements.",
      },
      {
        title: "AI Platform Requirements",
        content: "Model deployment platforms, monitoring tools, and integration capabilities with existing systems.",
      },
    ],
  }
}

function generateTrainingPlan(answers: Record<string, Answer>): PlaybookSection {
  const trainingApproach = answers.training_approach?.value as string

  let trainingContent = ""

  switch (trainingApproach) {
    case "Comprehensive upfront training":
      trainingContent =
        "Implement intensive training programs before AI deployment to ensure all users are prepared and confident."
      break
    case "Gradual rollout with ongoing support":
      trainingContent =
        "Deploy training in phases with continuous support and feedback mechanisms to ensure adoption success."
      break
    default:
      trainingContent =
        "Develop a flexible training program that accommodates different learning styles and organizational needs."
  }

  return {
    title: "Training & Change Management",
    content: trainingContent,
    subsections: [
      {
        title: "User Training Programs",
        content: "Comprehensive training curricula covering AI basics, tool-specific training, and best practices.",
      },
      {
        title: "Change Management",
        content: "Communication strategies, stakeholder engagement, and resistance management approaches.",
      },
    ],
  }
}

function generateGovernanceFramework(answers: Record<string, Answer>): PlaybookSection {
  const ethicsPriority = answers.ethics_framework?.value as number
  const dataGovernance = answers.data_governance?.value as string

  let governanceContent = "Establish a comprehensive AI governance framework that includes "

  if (ethicsPriority >= 7) {
    governanceContent += "robust ethical guidelines, bias monitoring, and responsible AI practices. "
  }

  if (dataGovernance?.includes("Minimal")) {
    governanceContent += "Significant focus on developing data governance policies and procedures is required."
  }

  return {
    title: "Governance Framework",
    content: governanceContent,
    subsections: [
      {
        title: "AI Ethics Committee",
        content: "Establish cross-functional committee to oversee ethical AI development and deployment.",
      },
      {
        title: "Policy Development",
        content: "Create comprehensive policies covering AI use, data handling, and decision-making processes.",
      },
    ],
  }
}

function generateSuccessMetrics(answers: Record<string, Answer>): PlaybookSection {
  const successMetrics = answers.success_metrics?.value as string[]

  let metricsContent = "Track success through key performance indicators including "

  if (successMetrics?.includes("Cost Reduction")) {
    metricsContent += "operational cost savings, "
  }
  if (successMetrics?.includes("Efficiency Gains")) {
    metricsContent += "process efficiency improvements, "
  }
  if (successMetrics?.includes("Customer Satisfaction")) {
    metricsContent += "customer experience enhancements, "
  }

  metricsContent += "and other relevant business outcomes."

  return {
    title: "Success Metrics & KPIs",
    content: metricsContent,
    subsections: [
      {
        title: "Business Metrics",
        content: "ROI, cost savings, revenue impact, and operational efficiency measures.",
      },
      {
        title: "Technical Metrics",
        content: "Model performance, system reliability, and user adoption rates.",
      },
    ],
  }
}

function generateNextSteps(answers: Record<string, Answer>): PlaybookSection {
  return {
    title: "Next Steps & Timeline",
    content:
      "Begin implementation with a 90-day foundation phase focusing on governance, team building, and infrastructure preparation.",
    subsections: [
      {
        title: "30-Day Quick Wins",
        content: "Establish AI governance committee, conduct stakeholder alignment sessions, and begin team training.",
      },
      {
        title: "90-Day Foundation",
        content: "Complete infrastructure assessment, finalize policies, and launch pilot program.",
      },
      {
        title: "6-Month Milestones",
        content: "Evaluate pilot results, refine processes, and plan for broader deployment.",
      },
    ],
  }
}
