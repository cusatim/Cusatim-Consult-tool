interface ContentItem {
  type: "heading" | "paragraph" | "list" | "separator"
  text?: string
  items?: string[]
}

interface PlaybookSection {
  id: string
  title: string
  complete: boolean
  isNew?: boolean
  content: ContentItem[]
}

interface PlaybookContent {
  sections: PlaybookSection[]
}

export function generatePlaybookContent(answers: Record<string, any>): PlaybookContent {
  const sections: PlaybookSection[] = []

  // Executive Summary - always first
  if (Object.keys(answers).length > 0) {
    sections.push({
      id: "executive-summary",
      title: "Executive Summary",
      complete: true,
      content: [
        {
          type: "paragraph",
          text: `This AI Implementation Playbook has been customized for your ${answers.welcome || "organization"} based on your responses to our strategic questionnaire.`,
        },
        {
          type: "paragraph",
          text: `Your primary focus area is ${answers.primary_concern || "comprehensive AI adoption"}, and this playbook provides targeted guidance to address your specific needs and concerns.`,
        },
      ],
    })
  }

  // Governance & Security Section
  if (answers.primary_concern === "Data security and privacy" || answers.security_measures || answers.data_governance) {
    sections.push({
      id: "governance-security",
      title: "Governance & Security Framework",
      complete: !!(answers.security_measures && answers.data_governance),
      isNew: !sections.find((s) => s.id === "governance-security"),
      content: [
        {
          type: "heading",
          text: "Data Security Requirements",
        },
        {
          type: "paragraph",
          text: answers.security_measures
            ? `Based on your security maturity rating of ${answers.security_measures}/10, we recommend ${answers.security_measures >= 7 ? "advanced AI-specific security measures" : "foundational security improvements before AI implementation"}.`
            : "Establish baseline security requirements for AI systems.",
        },
        {
          type: "list",
          items: [
            "Implement data encryption at rest and in transit",
            "Establish access controls for AI training data",
            "Create audit logs for all AI system interactions",
            "Regular security assessments of AI models",
          ],
        },
        {
          type: "separator",
        },
        {
          type: "heading",
          text: "Data Governance Framework",
        },
        {
          type: "paragraph",
          text:
            answers.data_governance === "Yes, comprehensive policies"
              ? "Build upon your existing comprehensive data governance policies to include AI-specific guidelines."
              : "Establish foundational data governance policies before AI implementation.",
        },
      ],
    })
  }

  // Compliance Section
  if (answers.compliance_focus && answers.compliance_focus.length > 0) {
    sections.push({
      id: "compliance",
      title: "Regulatory Compliance",
      complete: true,
      isNew: !sections.find((s) => s.id === "compliance"),
      content: [
        {
          type: "heading",
          text: "Applicable Compliance Frameworks",
        },
        {
          type: "paragraph",
          text: "Your organization must comply with the following frameworks:",
        },
        {
          type: "list",
          items: answers.compliance_focus.filter((item: string) => item !== "None of the above"),
        },
        {
          type: "paragraph",
          text: "Each framework requires specific AI implementation considerations and documentation requirements.",
        },
      ],
    })
  }

  // Implementation Strategy
  if (answers.team_size || answers.integration_scope) {
    sections.push({
      id: "implementation",
      title: "Implementation Strategy",
      complete: !!(answers.team_size && answers.integration_scope),
      isNew: !sections.find((s) => s.id === "implementation"),
      content: [
        {
          type: "heading",
          text: "Rollout Approach",
        },
        {
          type: "paragraph",
          text: answers.team_size
            ? `For a ${answers.team_size} organization, we recommend a ${getRecommendedApproach(answers.team_size)} approach.`
            : "Define your rollout strategy based on organizational size and complexity.",
        },
        {
          type: "paragraph",
          text: answers.integration_scope
            ? `Your planned ${answers.integration_scope} requires ${getScopeRecommendations(answers.integration_scope)}.`
            : "Determine integration scope and complexity requirements.",
        },
      ],
    })
  }

  // Ethics & Mission
  if (answers.ethics_framework || answers.primary_concern === "Ethical implications") {
    sections.push({
      id: "ethics",
      title: "Ethics & Responsible AI",
      complete: !!answers.ethics_framework,
      isNew: !sections.find((s) => s.id === "ethics"),
      content: [
        {
          type: "heading",
          text: "Ethical AI Framework",
        },
        {
          type: "paragraph",
          text: answers.ethics_framework
            ? `With an ethics importance rating of ${answers.ethics_framework}/10, ${answers.ethics_framework >= 7 ? "comprehensive ethical guidelines are essential" : "basic ethical considerations should be implemented"}.`
            : "Establish ethical guidelines for AI development and deployment.",
        },
        {
          type: "list",
          items: [
            "Bias detection and mitigation strategies",
            "Transparency and explainability requirements",
            "Fairness metrics and monitoring",
            "Human oversight and intervention protocols",
          ],
        },
      ],
    })
  }

  // Change Management
  if (answers.stakeholder_focus || answers.training_approach) {
    sections.push({
      id: "change-management",
      title: "Change Management & Training",
      complete: !!(answers.stakeholder_focus && answers.training_approach),
      isNew: !sections.find((s) => s.id === "change-management"),
      content: [
        {
          type: "heading",
          text: "Stakeholder Engagement",
        },
        {
          type: "paragraph",
          text: answers.stakeholder_focus
            ? "Key stakeholders identified for your AI initiative:"
            : "Identify and engage key stakeholders for successful AI adoption.",
        },
        ...(answers.stakeholder_focus
          ? [
              {
                type: "list" as const,
                items: answers.stakeholder_focus,
              },
            ]
          : []),
        {
          type: "separator",
        },
        {
          type: "heading",
          text: "Training Strategy",
        },
        {
          type: "paragraph",
          text: answers.training_approach
            ? `Based on your preference for ${answers.training_approach}, we recommend tailored learning programs.`
            : "Develop comprehensive training programs for AI adoption.",
        },
      ],
    })
  }

  // Success Metrics
  if (answers.success_metrics || answers.budget_focus) {
    sections.push({
      id: "success-metrics",
      title: "Success Metrics & ROI",
      complete: !!(answers.success_metrics && answers.budget_focus),
      isNew: !sections.find((s) => s.id === "success-metrics"),
      content: [
        {
          type: "heading",
          text: "Key Performance Indicators",
        },
        {
          type: "paragraph",
          text: answers.success_metrics
            ? "Your AI success will be measured by:"
            : "Define clear metrics for measuring AI implementation success.",
        },
        ...(answers.success_metrics
          ? [
              {
                type: "list" as const,
                items: answers.success_metrics,
              },
            ]
          : []),
        {
          type: "paragraph",
          text: answers.budget_focus
            ? `With a budget range of ${answers.budget_focus}, focus on ${getBudgetRecommendations(answers.budget_focus)}.`
            : "Align success metrics with budget constraints and business objectives.",
        },
      ],
    })
  }

  return { sections }
}

function getRecommendedApproach(teamSize: string): string {
  switch (teamSize) {
    case "1-10 people":
      return "agile, all-hands"
    case "11-50 people":
      return "phased departmental"
    case "51-200 people":
      return "structured multi-phase"
    case "201-1000 people":
      return "enterprise-grade staged"
    case "1000+ people":
      return "comprehensive enterprise"
    default:
      return "tailored"
  }
}

function getScopeRecommendations(scope: string): string {
  switch (scope) {
    case "Single department pilot":
      return "focused pilot methodology with clear success criteria"
    case "Multiple department rollout":
      return "coordinated cross-functional implementation"
    case "Organization-wide implementation":
      return "comprehensive change management and governance"
    case "Customer-facing applications":
      return "rigorous testing and gradual rollout strategies"
    case "Partner/vendor integrations":
      return "external stakeholder coordination and API management"
    default:
      return "flexible implementation planning"
  }
}

function getBudgetRecommendations(budget: string): string {
  switch (budget) {
    case "Under $10,000":
      return "open-source solutions and cloud-based tools"
    case "$10,000 - $50,000":
      return "SaaS platforms and basic consulting"
    case "$50,000 - $200,000":
      return "custom development and professional services"
    case "$200,000 - $1,000,000":
      return "enterprise solutions and comprehensive implementation"
    case "Over $1,000,000":
      return "cutting-edge technology and full-service partnerships"
    default:
      return "cost-effective solutions aligned with business value"
  }
}
