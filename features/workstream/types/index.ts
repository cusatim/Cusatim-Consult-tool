export interface WorkstreamStep {
  id: string
  title: string
  description: string
  assignee?: string
  dueDate?: Date
  status: "pending" | "in-progress" | "completed" | "blocked"
  dependencies?: string[]
  resources?: string[]
}

export interface Workstream {
  id: string
  title: string
  description: string
  status: "draft" | "active" | "paused" | "completed"
  owner: {
    name: string
    avatar: string
    initials: string
  }
  collaborators: Array<{
    name: string
    avatar: string
    initials: string
  }>
  steps: WorkstreamStep[]
  tags: string[]
  createdAt: Date
  updatedAt: Date
  progress: number
}

export interface WorkstreamFilter {
  status?: string
  assignee?: string
  search?: string
  tags?: string[]
}
