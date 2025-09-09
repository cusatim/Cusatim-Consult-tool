"use client"

import { motion } from "framer-motion"
import { Building2, Users, Target, AlertCircle, BookOpen } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import type { SimpleUserProfile } from "@/features/onboarding/types"
import type { PlaybookTemplate } from "../data/templates"

interface CompanyContextProps {
  profile: SimpleUserProfile | null
  selectedTemplate?: PlaybookTemplate | null
  className?: string
}

export function CompanyContext({ profile, selectedTemplate, className = "" }: CompanyContextProps) {
  if (!profile) return null

  // Get organization size display text
  const getOrgSizeText = (size: string | null) => {
    switch (size) {
      case 'startup': return '1-50 employees'
      case 'smb': return '51-500 employees'
      case 'enterprise': return '500+ employees'
      default: return 'Company'
    }
  }

  // Generate personalized context message
  const generateContextMessage = () => {
    const industry = profile.industry || 'your industry'
    const role = profile.role || 'your role'
    const orgSize = getOrgSizeText(profile.organizationSize)
    
    if (selectedTemplate) {
      return `Based on your ${industry.toLowerCase()} company (${orgSize}) and your role as ${role.toLowerCase()}, we're customizing this ${selectedTemplate.name} playbook to address your specific needs and challenges.`
    }
    
    return `Based on your ${industry.toLowerCase()} company (${orgSize}) and your role as ${role.toLowerCase()}, we'll personalize this playbook to address your specific context and challenges.`
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={className}
    >
      <Card className="border-cyan-200 bg-gradient-to-r from-cyan-50/50 to-blue-50/50">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Building2 className="w-4 h-4 text-white" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="text-sm font-semibold text-gray-900">Your Company Context</h3>
              </div>
              
              <p className="text-sm text-gray-700 mb-3">
                {generateContextMessage()}
              </p>
              
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
                {profile.industry && (
                  <div className="flex items-center space-x-1">
                    <Target className="w-3 h-3" />
                    <span>{profile.industry}</span>
                  </div>
                )}
                
                {profile.organizationSize && (
                  <div className="flex items-center space-x-1">
                    <Users className="w-3 h-3" />
                    <span>{getOrgSizeText(profile.organizationSize)}</span>
                  </div>
                )}
                
                {profile.role && (
                  <div className="flex items-center space-x-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{profile.role}</span>
                  </div>
                )}
                
                {selectedTemplate && (
                  <div className="flex items-center space-x-1">
                    <BookOpen className="w-3 h-3" />
                    <span>{selectedTemplate.name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}