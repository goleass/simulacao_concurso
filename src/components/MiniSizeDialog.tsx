import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (size: 10 | 20) => void
}

export function MiniSizeDialog({ open, onOpenChange, onPick }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Quantas questões?</DialogTitle>
          <DialogDescription>Escolha o tamanho do mini-simulado.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Button className="h-12" onClick={() => onPick(10)}>
            10 questões
          </Button>
          <Button className="h-12" onClick={() => onPick(20)}>
            20 questões
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
