import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

interface Props {
  title: string
  content: string
}

export function PassagePanel({ title, content }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-lg border p-3">
      <CollapsibleTrigger asChild>
        <Button variant="outline" className="h-12">
          {open ? 'Ocultar texto' : 'Mostrar texto'}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-3">
        <h3 className="font-bold">{title}</h3>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </CollapsibleContent>
    </Collapsible>
  )
}
