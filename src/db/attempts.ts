import { db, type Attempt } from './db'

export const createAttempt = async (attempt: Attempt): Promise<void> => {
  await db.attempts.add(attempt)
}

export const getAttempt = (id: string): Promise<Attempt | undefined> => db.attempts.get(id)

/** The one attempt with `finished_at` null, if any. */
export const getInProgress = (): Promise<Attempt | undefined> =>
  db.attempts.filter((a) => a.finished_at === null).first()

/** Deletes the in-progress attempt only; returns whether one existed. */
export const discardInProgress = async (): Promise<boolean> => {
  const open = await getInProgress()
  if (!open) return false
  await db.attempts.delete(open.id)
  return true
}

/** `response` is the displayed-option's original index, or null to clear. */
export const saveResponse = (id: string, index: number, response: number | null) =>
  db.transaction('rw', db.attempts, async () => {
    const attempt = await db.attempts.get(id)
    if (!attempt) throw new Error(`Attempt not found: ${id}`)
    attempt.items[index].response = response
    await db.attempts.put(attempt)
  })

export const toggleFlag = (id: string, index: number) =>
  db.transaction('rw', db.attempts, async () => {
    const attempt = await db.attempts.get(id)
    if (!attempt) throw new Error(`Attempt not found: ${id}`)
    attempt.items[index].flagged = !attempt.items[index].flagged
    await db.attempts.put(attempt)
  })

export const saveCurrentIndex = async (id: string, index: number): Promise<void> => {
  await db.attempts.update(id, { current_index: index })
}
