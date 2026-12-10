import { beforeEach, describe, expect, it } from 'vitest'
import { createAttempt } from '../db/attempts'
import { db, type Attempt } from '../db/db'
import { useAttemptStore } from './attemptStore'

const make = (): Attempt => ({
  id: 'a',
  profile_id: 'montenegro-2026-nutritionist',
  mode: 'mini',
  started_at: 1_700_000_000_000,
  finished_at: null,
  remaining_s: 0,
  items: [
    { question_id: 'q1', option_order: [2, 0, 1, 3], response: null, flagged: false },
    { question_id: 'q2', option_order: [0, 1, 2, 3], response: null, flagged: false },
  ],
  current_index: 0,
  warnings: [],
  result: null,
})

const savedResponses = async () => (await db.attempts.get('a'))!.items.map((i) => i.response)
const shownResponses = () => useAttemptStore.getState().attempt!.items.map((i) => i.response)

beforeEach(async () => {
  await db.delete()
  await db.open()
  await createAttempt(make())
  useAttemptStore.getState().load(make())
})

describe('attemptStore', () => {
  it('answer persists response before resolving', async () => {
    // displayed position 1 shows original option 0 (option_order [2, 0, 1, 3])
    await useAttemptStore.getState().answer(0, 1)
    expect(await savedResponses()).toEqual([0, null])
    expect(shownResponses()).toEqual([0, null])

    // taps fired together are applied one after the other, last tap wins
    const first = useAttemptStore.getState().answer(0, 2)
    const second = useAttemptStore.getState().answer(0, 3)
    await Promise.all([first, second])
    expect(await savedResponses()).toEqual([3, null])
    expect(shownResponses()).toEqual([3, null])
  })

  it('tapping selected option clears response', async () => {
    await useAttemptStore.getState().answer(1, 2)
    expect(await savedResponses()).toEqual([null, 2])

    await useAttemptStore.getState().answer(1, 2)

    expect(await savedResponses()).toEqual([null, null])
    expect(shownResponses()).toEqual([null, null])
  })

  it('failed write shows error and keeps previous response', async () => {
    await useAttemptStore.getState().answer(0, 1)
    expect(useAttemptStore.getState().error).toBeNull()
    await db.attempts.delete('a')

    await useAttemptStore.getState().answer(0, 2)

    expect(useAttemptStore.getState().error).toBe('Não foi possível salvar sua resposta. Tente de novo.')
    expect(shownResponses()).toEqual([0, null])
  })

  it('tapping selected option clears response under a shuffled order', async () => {
    // option_order [2, 0, 1, 3]: displayed 2 is original option 1
    await useAttemptStore.getState().answer(0, 2)
    expect(await savedResponses()).toEqual([1, null])

    await useAttemptStore.getState().answer(0, 2)

    expect(await savedResponses()).toEqual([null, null])
    expect(shownResponses()).toEqual([null, null])
  })
})
