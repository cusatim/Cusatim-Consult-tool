import type { Workstream, WorkstreamFilter } from "../types"
import { getClient } from "@/lib/apollo-client"
import { 
  GET_WORKSTREAMS, 
  GET_WORKSTREAM, 
  CREATE_WORKSTREAM, 
  UPDATE_WORKSTREAM, 
  DELETE_WORKSTREAM 
} from "@/graphql/operations/workstreams"

export class WorkstreamApi {
  private static client = getClient()

  static async getWorkstreams(filter?: WorkstreamFilter): Promise<Workstream[]> {
    const result = await this.client.query({
      query: GET_WORKSTREAMS,
      variables: { filter },
      fetchPolicy: 'cache-first'
    })
    
    return result.data.workstreams.map(this.transformWorkstream)
  }

  static async saveWorkstream(workstream: Omit<Workstream, "id" | "createdAt" | "updatedAt">): Promise<Workstream> {
    const result = await this.client.mutate({
      mutation: CREATE_WORKSTREAM,
      variables: { 
        input: {
          title: workstream.title,
          description: workstream.description,
          steps: workstream.steps || [],
          tags: workstream.tags || []
        }
      }
    })
    
    return this.transformWorkstream(result.data.createWorkstream)
  }

  static async getWorkstream(id: string): Promise<Workstream | null> {
    try {
      const result = await this.client.query({
        query: GET_WORKSTREAM,
        variables: { id },
        fetchPolicy: 'cache-first'
      })
      
      return result.data.workstream ? this.transformWorkstream(result.data.workstream) : null
    } catch (error) {
      console.error('Error fetching workstream:', error)
      return null
    }
  }

  static async updateWorkstream(id: string, updates: Partial<Omit<Workstream, "id" | "createdAt">>): Promise<Workstream> {
    const result = await this.client.mutate({
      mutation: UPDATE_WORKSTREAM,
      variables: { 
        id, 
        input: {
          ...(updates.title && { title: updates.title }),
          ...(updates.description !== undefined && { description: updates.description }),
          ...(updates.status && { status: updates.status.toUpperCase() }),
          ...(updates.steps && { steps: updates.steps }),
          ...(updates.tags && { tags: updates.tags }),
        }
      }
    })
    
    return this.transformWorkstream(result.data.updateWorkstream)
  }

  static async deleteWorkstream(id: string): Promise<void> {
    await this.client.mutate({
      mutation: DELETE_WORKSTREAM,
      variables: { id }
    })
  }

  // Transform GraphQL response to match existing Workstream interface
  private static transformWorkstream(gqlWorkstream: any): Workstream {
    return {
      id: gqlWorkstream.id,
      title: gqlWorkstream.title,
      description: gqlWorkstream.description,
      status: gqlWorkstream.status.toLowerCase() as Workstream["status"],
      steps: Array.isArray(gqlWorkstream.steps) ? gqlWorkstream.steps : [],
      progress: gqlWorkstream.progress || 0,
      owner: {
        name: gqlWorkstream.owner.name || gqlWorkstream.owner.email,
        avatar: "",
        initials: (gqlWorkstream.owner.name || gqlWorkstream.owner.email).substring(0, 2).toUpperCase()
      },
      tags: gqlWorkstream.tags || [],
      createdAt: new Date(gqlWorkstream.createdAt),
      updatedAt: new Date(gqlWorkstream.updatedAt)
    }
  }
}
