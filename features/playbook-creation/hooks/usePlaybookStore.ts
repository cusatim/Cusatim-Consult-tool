import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { PlaybookStore } from "../types"
import { questionsData } from "../data/questions"

interface PlaybookStoreActions {
  setAnswer: (questionId: string, value: string | string[] | number) => void
  setCurrentQuestion: (questionId: string | null) => void
  getNextQuestionId: () => string | null
  isComplete: () => boolean
  markPlaybookComplete: () => void
  reset: () => void
}

export const usePlaybookStore = create<PlaybookStore & PlaybookStoreActions>()(
  persist(
    (set, get) => ({
      answers: {},
      currentQuestionId: "welcome",
      isPlaybookCompleted: false,

      setAnswer: (questionId, value) => {
        set((state) => ({
          answers: {
            ...state.answers,
            [questionId]: { questionId, value },
          },
        }))
      },

      setCurrentQuestion: (questionId) => {
        set({ currentQuestionId: questionId })
      },

      getNextQuestionId: () => {
        const { currentQuestionId, answers } = get()
        if (!currentQuestionId) return null

        const currentQuestion = questionsData.find((q) => q.id === currentQuestionId)
        if (!currentQuestion) return null

        const currentAnswer = answers[currentQuestionId]
        if (!currentAnswer) return null

        if (currentQuestion.routes) {
          const answerValue = Array.isArray(currentAnswer.value) ? currentAnswer.value[0] : String(currentAnswer.value)
          return currentQuestion.routes[answerValue] || null
        }

        return null
      },

      isComplete: () => {
        const { currentQuestionId, answers } = get()

        if (!currentQuestionId) return false

        const currentAnswer = answers[currentQuestionId]
        if (!currentAnswer) return false

        const nextQuestionId = get().getNextQuestionId()
        return nextQuestionId === null
      },

      markPlaybookComplete: () => {
        set({ isPlaybookCompleted: true })
      },

      reset: () => {
        set({
          answers: {},
          currentQuestionId: "welcome",
          isPlaybookCompleted: false,
        })
      },
    }),
    {
      name: "playbook-store",
    },
  ),
)
