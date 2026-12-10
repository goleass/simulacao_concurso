import { create } from 'zustand'
import { saveResponse } from '../db/attempts'
import type { Attempt } from '../db/db'

export const SAVE_ERROR = 'Não foi possível salvar sua resposta. Tente de novo.'

interface AttemptState {
  attempt: Attempt | null
  error: string | null
  load: (attempt: Attempt) => void
  /** Taps run one at a time; the screen shows a response only once it is saved. */
  answer: (index: number, displayedOption: number) => Promise<void>
}

let queue: Promise<void> = Promise.resolve()

export const useAttemptStore = create<AttemptState>((set, get) => ({
  attempt: null,
  error: null,
  load: (attempt) => set({ attempt, error: null }),
  answer: (index, displayedOption) => {
    const run = async () => {
      const { attempt } = get()
      if (!attempt) return
      const item = attempt.items[index]
      const picked = item.option_order[displayedOption]
      const response = item.response === picked ? null : picked
      try {
        await saveResponse(attempt.id, index, response)
      } catch {
        set({ error: SAVE_ERROR })
        return
      }
      const items = attempt.items.map((it, i) => (i === index ? { ...it, response } : it))
      set({ attempt: { ...attempt, items }, error: null })
    }
    queue = queue.then(run)
    return queue
  },
}))
