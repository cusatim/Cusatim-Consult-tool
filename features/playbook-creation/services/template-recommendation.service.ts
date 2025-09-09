/**
 * Template Recommendation Service
 * Provides intelligent template recommendations based on user profile
 */

import type { SimpleUserProfile } from '@/features/onboarding/types'
import { 
  playbookTemplates, 
  type PlaybookTemplate,
  getTemplatesByIndustry,
  getTemplatesByRole,
  getTemplatesByOrgSize,
  getTemplatesByTechComfort,
  getTemplateById
} from '../data/templates'

export interface TemplateRecommendation {
  template: PlaybookTemplate
  score: number
  reasons: string[]
  matchType: 'perfect' | 'strong' | 'good' | 'suggested'
}

export class TemplateRecommendationService {
  /**
   * Get personalized template recommendations based on user profile
   */
  static getRecommendations(profile: SimpleUserProfile): TemplateRecommendation[] {
    const recommendations: TemplateRecommendation[] = []
    
    // Score each template based on profile match
    for (const template of playbookTemplates) {
      const recommendation = this.scoreTemplate(template, profile)
      if (recommendation.score > 0) {
        recommendations.push(recommendation)
      }
    }
    
    // Sort by score (highest first)
    recommendations.sort((a, b) => b.score - a.score)
    
    return recommendations
  }

  /**
   * Get top N recommendations for quick display
   */
  static getTopRecommendations(profile: SimpleUserProfile, limit: number = 3): TemplateRecommendation[] {
    const all = this.getRecommendations(profile)
    return all.slice(0, limit)
  }

  /**
   * Get recommendations by category
   */
  static getRecommendationsByCategory(profile: SimpleUserProfile): Map<string, TemplateRecommendation[]> {
    const recommendations = this.getRecommendations(profile)
    const byCategory = new Map<string, TemplateRecommendation[]>()
    
    for (const rec of recommendations) {
      const category = rec.template.category
      if (!byCategory.has(category)) {
        byCategory.set(category, [])
      }
      byCategory.get(category)!.push(rec)
    }
    
    return byCategory
  }

  /**
   * Score a single template based on user profile
   */
  private static scoreTemplate(template: PlaybookTemplate, profile: SimpleUserProfile): TemplateRecommendation {
    let score = 0
    const reasons: string[] = []
    
    // Industry match (40 points)
    if (profile.industry) {
      if (template.industries.includes(profile.industry)) {
        score += 40
        reasons.push(`Perfect for ${profile.industry} industry`)
      } else if (template.industries.includes('All')) {
        score += 10
        reasons.push('Applicable to all industries')
      }
    }
    
    // Role match (30 points)
    if (profile.role) {
      if (template.roles.includes(profile.role)) {
        score += 30
        reasons.push(`Designed for ${profile.role}`)
      } else if (template.roles.some(role => this.isRelatedRole(role, profile.role!))) {
        score += 15
        reasons.push(`Relevant for ${profile.role}`)
      } else if (template.roles.includes('All')) {
        score += 5
        reasons.push('Suitable for all roles')
      }
    }
    
    // Organization size match (20 points)
    if (profile.organizationSize) {
      if (template.organizationSizes.includes(profile.organizationSize)) {
        score += 20
        reasons.push(`Scaled for ${profile.organizationSize} organizations`)
      }
    }
    
    // Tech comfort level match (10 points)
    if (template.techComfortRequired <= profile.techComfortLevel) {
      score += 10
      if (profile.techComfortLevel <= 4 && template.difficulty === 'beginner') {
        score += 5
        reasons.push('Beginner-friendly approach')
      }
    } else {
      // Penalize if template requires higher tech comfort
      score -= 20
    }
    
    // Determine match type based on score
    let matchType: TemplateRecommendation['matchType'] = 'suggested'
    if (score >= 80) matchType = 'perfect'
    else if (score >= 60) matchType = 'strong'
    else if (score >= 40) matchType = 'good'
    
    // Add match type to reasons
    if (matchType === 'perfect') {
      reasons.unshift('Perfect match for your profile')
    } else if (matchType === 'strong') {
      reasons.unshift('Strong match for your needs')
    }
    
    return {
      template,
      score,
      reasons,
      matchType
    }
  }

  /**
   * Check if two roles are related
   */
  private static isRelatedRole(role1: string, role2: string): boolean {
    const roleGroups = [
      ['Executive Leadership', 'CEO', 'CTO', 'COO', 'CFO', 'Founder'],
      ['Department Manager', 'Team Lead', 'Project Manager', 'Engineering Manager'],
      ['Product Manager', 'Product Owner', 'Innovation Lead'],
      ['HR Manager', 'HR Director', 'People Operations'],
      ['Compliance Officer', 'Risk Management', 'Legal'],
    ]
    
    for (const group of roleGroups) {
      if (group.includes(role1) && group.includes(role2)) {
        return true
      }
    }
    
    return false
  }

  /**
   * Get a specific template with context
   */
  static getTemplateWithContext(templateId: string, profile?: SimpleUserProfile): {
    template: PlaybookTemplate | undefined
    recommendation?: TemplateRecommendation
  } {
    const template = getTemplateById(templateId)
    if (!template) {
      return { template: undefined }
    }
    
    if (profile) {
      const recommendation = this.scoreTemplate(template, profile)
      return { template, recommendation }
    }
    
    return { template }
  }

  /**
   * Get fallback templates for users without complete profiles
   */
  static getFallbackTemplates(): PlaybookTemplate[] {
    // Return popular, beginner-friendly templates
    return playbookTemplates.filter(template => 
      template.difficulty === 'beginner' && 
      template.techComfortRequired <= 5
    ).slice(0, 3)
  }

  /**
   * Get template suggestions based on partial profile
   */
  static getQuickSuggestions(partialProfile: Partial<SimpleUserProfile>): PlaybookTemplate[] {
    let templates = [...playbookTemplates]
    
    if (partialProfile.industry) {
      const industryTemplates = getTemplatesByIndustry(partialProfile.industry)
      if (industryTemplates.length > 0) {
        templates = industryTemplates
      }
    }
    
    if (partialProfile.role) {
      templates = templates.filter(t => 
        t.roles.includes(partialProfile.role!) || t.roles.includes('All')
      )
    }
    
    if (partialProfile.organizationSize) {
      templates = templates.filter(t => 
        t.organizationSizes.includes(partialProfile.organizationSize!)
      )
    }
    
    if (partialProfile.techComfortLevel) {
      templates = templates.filter(t => 
        t.techComfortRequired <= partialProfile.techComfortLevel!
      )
    }
    
    // Return top 5 matches
    return templates.slice(0, 5)
  }

  /**
   * Generate contextual CTA text based on profile and template
   */
  static generateCTAText(template: PlaybookTemplate, profile?: SimpleUserProfile): string {
    if (!profile) {
      return `Create ${template.name}`
    }
    
    // Personalized CTA based on profile
    if (profile.industry && template.industries.includes(profile.industry)) {
      return `Create Your ${profile.industry} ${template.name}`
    }
    
    if (profile.role && template.roles.includes(profile.role)) {
      return `Build ${template.name} for ${profile.role}`
    }
    
    if (profile.organizationSize === 'startup' && template.organizationSizes.includes('startup')) {
      return `Launch Your ${template.name}`
    }
    
    return `Start ${template.name}`
  }

  /**
   * Get estimated completion time with adjustment for tech comfort
   */
  static getAdjustedTime(template: PlaybookTemplate, techComfortLevel: number): number {
    let timeMultiplier = 1
    
    // Adjust time based on tech comfort vs requirement
    const comfortGap = template.techComfortRequired - techComfortLevel
    if (comfortGap > 0) {
      // User is less comfortable than required, will take longer
      timeMultiplier = 1 + (comfortGap * 0.1) // 10% more time per comfort level gap
    } else if (comfortGap < -2) {
      // User is much more comfortable, might go faster
      timeMultiplier = 0.9 // 10% faster for expert users
    }
    
    return Math.round(template.estimatedTime * timeMultiplier)
  }
}