import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface Props {
  letter: string
  text: string
  selected: boolean
  onSelect: () => void
  /** Review mode: the option is read-only and marked with its verdict. */
  review?: { status: 'correct' | 'wrong' | null; label: string | null }
}

export function OptionCard({ letter, text, selected, onSelect, review }: Props) {
  return (
    <Card
      className={cn(
        'p-0 text-[length:inherit]',
        selected && 'bg-primary/10 ring-2 ring-primary',
        review?.status === 'correct' && 'bg-green-100 ring-2 ring-green-600',
        review?.status === 'wrong' && 'bg-red-100 ring-2 ring-red-600',
      )}
    >
      <button
        type="button"
        aria-pressed={review ? undefined : selected}
        data-status={review?.status ?? undefined}
        disabled={review !== undefined}
        onClick={onSelect}
        className="flex min-h-12 w-full cursor-pointer items-start gap-3 p-3 text-left disabled:cursor-default"
      >
        <span className="font-bold">{letter}</span>
        <span className="flex-1">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ p: 'span' }}>
            {text}
          </ReactMarkdown>
        </span>
        {review?.label && <span className="text-sm font-semibold">{review.label}</span>}
      </button>
    </Card>
  )
}
