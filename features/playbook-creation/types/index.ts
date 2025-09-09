export interface Question {
  id: string
  type: "single-choice" | "multi-select" | "scale" | "text"
  title: string
  description?: string
  options?: string[]
  scaleMin?: number
  scaleMax?: number
  scaleLabels?: { min: string; max: string }
  routes?: Record<string, string>
}

export interface Answer {
  questionId: string
  value: string | string[] | number
}

export interface PlaybookSection {
  title: string
  content: string
  subsections?: PlaybookSection[]
}

export interface GeneratedPlaybook {
  title: string
  sections: PlaybookSection[]
  metadata: {
    organizationType: string
    primaryConcern: string
    generatedAt: Date
  }
}

export interface PlaybookStore {
  answers: Record<string, Answer>
  currentQuestionId: string | null
  isPlaybookCompleted: boolean
}
