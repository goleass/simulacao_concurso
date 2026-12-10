import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface Props {
  letter: string
  text: string
  selected: boolean
  onSelect: () => void
}

export function OptionCard({ letter, text, selected, onSelect }: Props) {
  return (
    <Card
      className={cn('p-0 text-[length:inherit]', selected && 'bg-primary/10 ring-2 ring-primary')}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className="flex min-h-12 w-full cursor-pointer items-start gap-3 p-3 text-left"
      >
        <span className="font-bold">{letter}</span>
        <span className="flex-1">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ p: 'span' }}>
            {text}
          </ReactMarkdown>
        </span>
      </button>
    </Card>
  )
}
