import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { backupFileName, exportBackup } from '@/backup/export'
import { importBackup, parseBackup } from '@/backup/import'
import type { Backup } from '@/backup/schema'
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
import { Button } from '@/components/ui/button'

const INVALID_FILE = 'Arquivo de backup inválido. Nada foi alterado.'
const IMPORT_FAILED = 'Não foi possível importar o backup. Nada foi alterado.'

const downloadJson = (text: string, fileName: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function BackupSection() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [error, setError] = useState<string | null>(null)

  const exportFile = async () => {
    setError(null)
    const now = new Date()
    downloadJson(JSON.stringify(await exportBackup(now), null, 2), backupFileName(now))
  }

  const pickFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // lets the same file be picked again after a cancel or an error
    event.target.value = ''
    if (!file) return
    setError(null)
    let parsed: ReturnType<typeof parseBackup>
    try {
      parsed = parseBackup(await file.text())
    } catch {
      parsed = { ok: false, error: 'invalid' }
    }
    if (parsed.ok) setPending(parsed.backup)
    else setError(INVALID_FILE)
  }

  const confirmImport = async () => {
    if (!pending) return
    try {
      await importBackup(pending)
      toast.success('Backup importado')
    } catch {
      setError(IMPORT_FAILED)
    }
    setPending(null)
  }

  return (
    <div className="flex flex-col gap-3">
      <Button variant="outline" className="h-12" onClick={() => void exportFile()}>
        Exportar backup
      </Button>
      <Button variant="outline" className="h-12" onClick={() => fileInput.current?.click()}>
        Importar backup
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        aria-label="Arquivo de backup"
        className="hidden"
        onChange={(event) => void pickFile(event)}
      />
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Importar backup</AlertDialogTitle>
            <AlertDialogDescription>
              Importar substitui todo o histórico atual pelo do arquivo. Continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmImport()}>Importar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
