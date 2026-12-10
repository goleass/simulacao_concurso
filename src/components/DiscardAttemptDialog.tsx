import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { AttemptMode } from '@/db/db'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  /** Mode of the attempt that would be discarded; a practice is called "treino". */
  inProgressMode?: AttemptMode
  title?: string
}

export function DiscardAttemptDialog({
  open,
  onOpenChange,
  onConfirm,
  inProgressMode,
  title,
}: Props) {
  const practice = inProgressMode === 'practice'
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title ?? (practice ? 'Treino em andamento' : 'Simulado em andamento')}</AlertDialogTitle>
          <AlertDialogDescription>
            {practice
              ? 'Você tem um treino em andamento. Começar outro vai descartá-lo.'
              : 'Você tem um simulado em andamento. Começar outro vai descartá-lo.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Descartar e começar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
