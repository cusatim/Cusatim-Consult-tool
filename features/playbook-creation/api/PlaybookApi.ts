import type { GeneratedPlaybook, Answer } from "../types"
import type { UserProfile } from "../types/enhanced"
import { getClient } from "@/lib/apollo-client"
import { 
  GET_DOCUMENTS, 
  GET_DOCUMENT, 
  CREATE_DOCUMENT, 
  UPDATE_DOCUMENT, 
  DELETE_DOCUMENT 
} from "@/graphql/operations/documents"
import { EXPORT_DOCUMENT } from "@/features/export/api/operations"

export class PlaybookApi {
  private static client = getClient()

  static async generatePlaybook(
    answers: Record<string, Answer>, 
    options: {
      userProfile?: UserProfile
      onProgress?: (progress: { currentSection: string, completedSections: number, totalSections: number, estimatedTimeRemaining: number }) => void
      useAI?: boolean
    } = {}
  ): Promise<GeneratedPlaybook> {
    const { userProfile, onProgress, useAI = true } = options

    try {
      // Try AI generation first if enabled
      if (useAI) {
        const { generateAIPlaybook } = await import("../services/ai-playbook-generator")
        return await generateAIPlaybook(answers, { userProfile }, onProgress)
      }
    } catch (error) {
      console.warn("AI playbook generation failed, falling back to static generator:", error)
    }

    // Fallback to static generator
    const { generatePlaybook } = await import("../services/playbook-generator")
    return generatePlaybook(answers)
  }

  static async savePlaybook(playbook: GeneratedPlaybook): Promise<{ id: string }> {
    const result = await this.client.mutate({
      mutation: CREATE_DOCUMENT,
      variables: { 
        input: {
          title: playbook.title,
          type: 'PLAYBOOK',
          content: {
            sections: playbook.sections,
            metadata: playbook.metadata || {},
            answers: playbook.answers || {}
          },
          tags: playbook.tags || []
        }
      }
    })
    
    return { id: result.data.createDocument.id }
  }

  static async getPlaybook(id: string): Promise<GeneratedPlaybook | null> {
    try {
      const result = await this.client.query({
        query: GET_DOCUMENT,
        variables: { id },
        fetchPolicy: 'cache-first'
      })
      
      if (!result.data.document || result.data.document.type !== 'PLAYBOOK') {
        return null
      }

      return this.transformDocumentToPlaybook(result.data.document)
    } catch (error) {
      console.error('Error fetching playbook:', error)
      return null
    }
  }

  static async getAllPlaybooks(): Promise<GeneratedPlaybook[]> {
    const result = await this.client.query({
      query: GET_DOCUMENTS,
      variables: { 
        filter: { 
          type: ['PLAYBOOK'] 
        } 
      },
      fetchPolicy: 'cache-first'
    })
    
    return result.data.documents.map(this.transformDocumentToPlaybook)
  }

  static async updatePlaybook(id: string, updates: Partial<GeneratedPlaybook>): Promise<GeneratedPlaybook> {
    // Get existing document first
    const existing = await this.getPlaybook(id)
    if (!existing) {
      throw new Error('Playbook not found')
    }

    const result = await this.client.mutate({
      mutation: UPDATE_DOCUMENT,
      variables: { 
        id, 
        input: {
          ...(updates.title && { title: updates.title }),
          content: {
            sections: updates.sections || existing.sections,
            metadata: updates.metadata || existing.metadata || {},
            answers: updates.answers || existing.answers || {}
          },
          ...(updates.tags && { tags: updates.tags }),
        }
      }
    })
    
    return this.transformDocumentToPlaybook(result.data.updateDocument)
  }

  static async deletePlaybook(id: string): Promise<void> {
    await this.client.mutate({
      mutation: DELETE_DOCUMENT,
      variables: { id }
    })
  }

  static async exportPlaybook(playbook: GeneratedPlaybook, format: "markdown" | "pdf" | "json"): Promise<{ 
    fileUrl: string; 
    filename: string; 
    format: string; 
    expiresAt: string 
  }> {
    if (!playbook.id) {
      throw new Error("Playbook must be saved before exporting")
    }

    // Map format to GraphQL enum
    const formatMap: Record<string, string> = {
      "markdown": "MARKDOWN",
      "pdf": "PDF", 
      "json": "JSON"
    }

    const gqlFormat = formatMap[format]
    if (!gqlFormat) {
      throw new Error(`Unsupported export format: ${format}`)
    }

    try {
      const result = await this.client.mutate({
        mutation: EXPORT_DOCUMENT,
        variables: {
          id: playbook.id,
          format: gqlFormat
        }
      })

      return result.data.exportDocument
    } catch (error) {
      console.error('Error exporting playbook:', error)
      
      // Fallback to local markdown generation for backward compatibility
      if (format === "markdown") {
        const markdown = PlaybookApi.convertToMarkdown(playbook)
        const blob = new Blob([markdown], { type: "text/markdown" })
        const url = URL.createObjectURL(blob)
        
        return {
          fileUrl: url,
          filename: `${playbook.title.replace(/[^a-zA-Z0-9-_]/g, '-')}.md`,
          format: "MARKDOWN",
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
        }
      }
      
      throw new Error(`Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private static convertToMarkdown(playbook: GeneratedPlaybook): string {
    let markdown = `# ${playbook.title}\n\n`

    playbook.sections.forEach((section) => {
      markdown += `## ${section.title}\n\n${section.content}\n\n`

      if (section.subsections) {
        section.subsections.forEach((subsection) => {
          markdown += `### ${subsection.title}\n\n${subsection.content}\n\n`
        })
      }
    })

    return markdown
  }

  // Transform GraphQL Document to GeneratedPlaybook interface
  private static transformDocumentToPlaybook(gqlDoc: any): GeneratedPlaybook {
    const content = gqlDoc.content || {}
    
    return {
      id: gqlDoc.id,
      title: gqlDoc.title,
      sections: content.sections || [],
      metadata: content.metadata || {},
      answers: content.answers || {},
      tags: gqlDoc.tags || [],
      createdAt: new Date(gqlDoc.createdAt),
      updatedAt: new Date(gqlDoc.updatedAt)
    }
  }
}
