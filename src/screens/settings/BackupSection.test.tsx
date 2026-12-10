import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { backupFileName } from '@/backup/export'
import { finishedAttempt, openAttempt, sampleReviews, sampleStats, validBackup } from '@/backup/fixtures'
import { Toaster } from '@/components/ui/sonner'
import { db } from '@/db/db'
import { makeStats } from '@/engine/fixtures'
import { BackupSection } from './BackupSection'

const localAttempt = { ...finishedAttempt, id: 'local-attempt' }
const localStats = makeStats('local-q', { seen: 7 })
const localReview = { question_id: 'local-q', decision: 'problem' as const, comment: 'x', date: '2026-11-30' }

const seedLocal = async () => {
  await db.attempts.add(localAttempt)
  await db.stats.add(localStats)
  await db.reviews.add(localReview)
}
const expectLocalUntouched = async () => {
  expect(await db.attempts.toArray()).toEqual([localAttempt])
  expect(await db.stats.toArray()).toEqual([localStats])
  expect(await db.reviews.toArray()).toEqual([localReview])
}

const backupFile = (content: unknown) =>
  new File([typeof content === 'string' ? content : JSON.stringify(content)], 'backup.json', {
    type: 'application/json',
  })

const renderSection = () => {
  const user = userEvent.setup()
  render(
    <>
      <BackupSection />
      <Toaster />
    </>,
  )
  const pick = (file: File) => user.upload(screen.getByLabelText('Arquivo de backup'), file)
  return { user, pick }
}

beforeEach(async () => {
  await db.delete()
  await db.open()
})

afterEach(() => {
  toast.dismiss()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('BackupSection', () => {
  it('exports a dated file with every record', async () => {
    await db.attempts.bulkAdd([finishedAttempt, openAttempt])
    await db.stats.bulkAdd(sampleStats)
    await db.reviews.bulkAdd(sampleReviews)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 10, 15, 30))
    let blob: Blob | undefined
    URL.createObjectURL = vi.fn((b: Blob) => {
      blob = b
      return 'blob:backup'
    })
    URL.revokeObjectURL = vi.fn()
    const downloads: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download)
    })
    const { user } = renderSection()

    await user.click(screen.getByRole('button', { name: 'Exportar backup' }))

    await waitFor(() => expect(downloads).toEqual(['simulado-backup-2026-12-10.json']))
    expect(downloads[0]).toBe(backupFileName(new Date(2026, 11, 10)))
    const file = JSON.parse(await blob!.text())
    expect(file).toEqual({
      format_version: 1,
      exported_at: new Date(2026, 11, 10, 15, 30).toISOString(),
      app_version: expect.any(String),
      attempts: [finishedAttempt, openAttempt],
      stats: sampleStats,
      reviews: sampleReviews,
    })
  })

  it('asks before replacing history', async () => {
    await seedLocal()
    const { pick } = renderSection()

    await pick(backupFile(validBackup()))

    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByText('Importar substitui todo o histórico atual pelo do arquivo. Continuar?'),
    ).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Importar' })).toBeVisible()
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeVisible()
    // asking alone changes nothing
    await expectLocalUntouched()
  })

  it('cancel on the import question keeps current history', async () => {
    await seedLocal()
    const { user, pick } = renderSection()
    await pick(backupFile(validBackup()))

    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await expectLocalUntouched()
    expect(screen.queryByText('Backup importado')).not.toBeInTheDocument()
  })

  it('confirming the import replaces history and shows Backup importado', async () => {
    await seedLocal()
    const { user, pick } = renderSection()
    await pick(backupFile(validBackup()))

    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Importar' }))

    expect(await screen.findByText('Backup importado')).toBeVisible()
    expect(await db.attempts.toArray()).toEqual([finishedAttempt, openAttempt])
    expect(await db.stats.toArray()).toEqual(sampleStats)
    expect(await db.reviews.toArray()).toEqual(sampleReviews)
  })

  it.each([
    ['not JSON', 'isto não é json'],
    ['an empty file', ''],
    ['a wrong shape', { hello: 'world' }],
    ['format_version 2', { ...validBackup(), format_version: 2 }],
  ])('invalid file (%s) shows the error and changes nothing', async (_name, content) => {
    await seedLocal()
    const { pick } = renderSection()

    await pick(backupFile(content))

    expect(await screen.findByRole('alert')).toHaveTextContent('Arquivo de backup inválido. Nada foi alterado.')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await expectLocalUntouched()
  })

  it('failed import shows the error and keeps previous records', async () => {
    await seedLocal()
    vi.spyOn(db.reviews, 'bulkAdd').mockRejectedValue(new Error('disk full'))
    const { user, pick } = renderSection()
    await pick(backupFile(validBackup()))

    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Importar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível importar o backup. Nada foi alterado.',
    )
    expect(screen.queryByText('Backup importado')).not.toBeInTheDocument()
    await expectLocalUntouched()
  })
})
