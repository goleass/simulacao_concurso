import { useEffect, useState } from 'react'
import { db } from '@/db/db'

/** Probes IndexedDB at mount; renders the warning when the database cannot be opened. */
export function StorageWarning() {
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    db.open().catch(() => {
      if (!cancelled) setUnavailable(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!unavailable) return null
  return (
    <p role="alert" className="rounded-lg border border-destructive p-3 text-sm text-destructive">
      Não foi possível salvar dados neste navegador. O histórico não será guardado.
    </p>
  )
}
