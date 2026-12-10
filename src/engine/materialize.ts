import type { Question } from '../schemas/question'
import type { Item } from './types'

export interface DisplayOption {
  letter: string
  text: string
  /** Index in the question file's `options`; this is what a response stores. */
  index: number
}

export interface DisplayQuestion {
  item: Item
  question: Question
  options: DisplayOption[]
}

const LETTERS = 'ABCDE'

export const correctLetter = (item: Item, question: Question): string =>
  LETTERS[item.option_order.indexOf(question.answer)]

/** Replays stored items in stored order. Items whose question left the bank are skipped. */
export const materialize = (
  items: readonly Item[],
  questions: readonly Question[],
): DisplayQuestion[] =>
  items.flatMap((item) => {
    const question = questions.find((q) => q.id === item.question_id)
    if (!question) return []
    return [
      {
        item,
        question,
        options: item.option_order.map((index, position) => ({
          letter: LETTERS[position],
          text: question.options[index],
          index,
        })),
      },
    ]
  })
