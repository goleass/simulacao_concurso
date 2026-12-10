import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Item } from '@/engine/types'
import type { Passage } from '@/schemas/passage'
import type { Question } from '@/schemas/question'
import { OptionCard } from './OptionCard'
import { PassagePanel } from './PassagePanel'

interface Props {
  question: Question
  passage?: Passage
  item: Item
  /** Stem, passage and option font size in px. */
  fontSize: number
  /** Receives the displayed position of the tapped option. */
  onSelect?: (displayedOption: number) => void
  /** Marks the correct option and a wrong response; options stop being selectable. */
  review?: boolean
}

/** A voided question counts as correct (as the score does), so no option is marked right or wrong. */
const VOIDED_NOTE = 'Anulada — conta como acerto'

const reviewOf = (original: number, response: number | null, answer: number, voided: boolean) => {
  if (voided) return { status: null, label: null }
  const chosen = response === original
  if (original === answer) return { status: 'correct' as const, label: chosen ? 'Correta (sua resposta)' : 'Correta' }
  if (chosen) return { status: 'wrong' as const, label: 'Errada (sua resposta)' }
  return { status: null, label: null }
}

export function QuestionBody({ question, passage, item, fontSize, onSelect, review }: Props) {
  return (
    <div className="flex flex-col gap-4" style={{ fontSize }}>
      {question.passage_id && passage && <PassagePanel title={passage.title} content={passage.content} />}
      <div data-testid="stem">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{question.stem}</ReactMarkdown>
      </div>
      {question.image && (
        <img src={question.image} alt="Imagem da questão" className="max-w-full" />
      )}
      {review && question.status === 'voided' && (
        <p className="font-semibold text-green-700">{VOIDED_NOTE}</p>
      )}
      <div className="flex flex-col gap-2" data-testid="options">
        {item.option_order.map((original, displayed) => (
          <OptionCard
            key={original}
            letter={String.fromCharCode(65 + displayed)}
            text={question.options[original]}
            selected={item.response === original}
            onSelect={() => onSelect?.(displayed)}
            review={review ? reviewOf(original, item.response, question.answer, question.status === 'voided') : undefined}
          />
        ))}
      </div>
    </div>
  )
}
