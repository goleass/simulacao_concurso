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
  onSelect: (displayedOption: number) => void
}

export function QuestionBody({ question, passage, item, fontSize, onSelect }: Props) {
  return (
    <div className="flex flex-col gap-4" style={{ fontSize }}>
      {question.passage_id && passage && <PassagePanel title={passage.title} content={passage.content} />}
      <div data-testid="stem">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{question.stem}</ReactMarkdown>
      </div>
      {question.image && (
        <img src={question.image} alt="Imagem da questão" className="max-w-full" />
      )}
      <div className="flex flex-col gap-2" data-testid="options">
        {item.option_order.map((original, displayed) => (
          <OptionCard
            key={original}
            letter={String.fromCharCode(65 + displayed)}
            text={question.options[original]}
            selected={item.response === original}
            onSelect={() => onSelect(displayed)}
          />
        ))}
      </div>
    </div>
  )
}
