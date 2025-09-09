import type { Document, DocumentFilter } from "../types"
import { getClient } from "@/lib/apollo-client"
import { 
  GET_DOCUMENTS, 
  GET_DOCUMENT, 
  CREATE_DOCUMENT, 
  UPDATE_DOCUMENT, 
  DELETE_DOCUMENT, 
  DUPLICATE_DOCUMENT 
} from "@/graphql/operations/documents"

export class DocumentApi {
  private static client = getClient()

  static async getDocuments(filter?: DocumentFilter): Promise<Document[]> {
    const result = await this.client.query({
      query: GET_DOCUMENTS,
      variables: { filter },
      fetchPolicy: 'cache-first'
    })
    
    return result.data.documents.map(this.transformDocument)
  }

  static async createDocument(type: string): Promise<Document> {
    const result = await this.client.mutate({
      mutation: CREATE_DOCUMENT,
      variables: { 
        input: { 
          title: `New ${type}`,
          type: type.toUpperCase(),
          content: {},
          tags: []
        } 
      }
    })
    
    return this.transformDocument(result.data.createDocument)
  }

  static async saveDocument(
    document: Omit<Document, "id" | "lastModified" | "createdAt" | "updatedAt">
  ): Promise<Document> {
    // For new documents, use create mutation
    if (!('id' in document) || !document.id) {
      return this.createDocument(document.type)
    }

    const result = await this.client.mutate({
      mutation: UPDATE_DOCUMENT,
      variables: { 
        id: document.id, 
        input: {
          title: document.title,
          content: document.content || {},
          status: document.status?.toUpperCase(),
          tags: document.tags || []
        }
      }
    })
    
    return this.transformDocument(result.data.updateDocument)
  }

  static async deleteDocument(id: string): Promise<void> {
    await this.client.mutate({
      mutation: DELETE_DOCUMENT,
      variables: { id }
    })
  }

  static async duplicateDocument(id: string): Promise<Document> {
    const result = await this.client.mutate({
      mutation: DUPLICATE_DOCUMENT,
      variables: { id }
    })
    
    return this.transformDocument(result.data.duplicateDocument)
  }

  static async getDocument(id: string): Promise<Document | null> {
    try {
      const result = await this.client.query({
        query: GET_DOCUMENT,
        variables: { id },
        fetchPolicy: 'cache-first'
      })
      
      return result.data.document ? this.transformDocument(result.data.document) : null
    } catch (error) {
      console.error('Error fetching document:', error)
      return null
    }
  }

  // Transform GraphQL response to match existing Document interface
  private static transformDocument(gqlDoc: any): Document {
    return {
      id: gqlDoc.id,
      title: gqlDoc.title,
      type: gqlDoc.type.toLowerCase() as Document["type"],
      status: gqlDoc.status.toLowerCase() as Document["status"],
      progress: gqlDoc.progress || 0,
      content: gqlDoc.content,
      owner: {
        name: gqlDoc.owner.name || gqlDoc.owner.email,
        avatar: "",
        initials: (gqlDoc.owner.name || gqlDoc.owner.email).substring(0, 2).toUpperCase()
      },
      collaborators: gqlDoc.collaborators?.map((c: any) => ({
        name: c.name || c.email,
        avatar: "",
        initials: (c.name || c.email).substring(0, 2).toUpperCase()
      })) || [],
      tags: gqlDoc.tags || [],
      description: gqlDoc.content?.description || `A ${gqlDoc.type.toLowerCase()} document`,
      createdAt: new Date(gqlDoc.createdAt),
      updatedAt: new Date(gqlDoc.updatedAt),
      lastModified: new Date(gqlDoc.updatedAt),
      createdBy: gqlDoc.owner.name || gqlDoc.owner.email
    }
  }
}