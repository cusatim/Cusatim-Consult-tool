export interface Document {
  id: string
  title: string
  type: "playbook" | "workstream" | "policy" | "strategy" | "run-of-show"
  status: "draft" | "review" | "active" | "updating" | "archived"
  progress: number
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
  createdAt: Date
  updatedAt: Date
  lastModified: Date
  createdBy: string
  tags: string[]
  description?: string
  content?: any
}

export interface DocumentFilter {
  status?: string
  type?: string
  search?: string
  tags?: string[]
}

export interface DocumentView {
  type: "grid" | "list" | "calendar"
}
