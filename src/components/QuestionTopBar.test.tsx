import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, defaultSettings } from '@/db/db'
import { QuestionTopBar } from './QuestionTopBar'

const START = Date.UTC(2026, 11, 10, 12, 0, 0)

beforeEach(async () => {
  await db.settings.put({ ...defaultSettings })
})
afterEach(() => {
  vi.useRealTimers()
})

function Bar({
  mode = 'full',
  initialFont = 16,
  onOpenGrid = () => {},
}: {
  mode?: 'full' | 'mini'
  initialFont?: number
  onOpenGrid?: () => void
}) {
  const [font, setFont] = useState(initialFont)
  return (
    <>
      <QuestionTopBar
        mode={mode}
        startedAt={START}
        durationMin={210}
        position={7}
        total={40}
        subjectName="Língua Portuguesa"
        fontSize={font}
        onFontSizeChange={setFont}
        onOpenGrid={onOpenGrid}
      />
      <output data-testid="font">{font}</output>
    </>
  )
}

describe('QuestionTopBar', () => {
  it('full mode shows countdown position and subject', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(START + 1000)
    render(<Bar />)
    expect(screen.getByLabelText('Tempo restante')).toHaveTextContent('3:29:59')
    expect(screen.getByText('7 de 40')).toBeInTheDocument()
    expect(screen.getByText('Língua Portuguesa')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(screen.getByLabelText('Tempo restante')).toHaveTextContent('3:28:59')
  })

  it('mini mode shows no countdown', () => {
    render(<Bar mode="mini" />)
    expect(screen.queryByLabelText('Tempo restante')).not.toBeInTheDocument()
    expect(screen.queryByText(/^\d+:\d{2}:\d{2}$/)).not.toBeInTheDocument()
    expect(screen.getByText('7 de 40')).toBeInTheDocument()
    expect(screen.getByText('Língua Portuguesa')).toBeInTheDocument()
  })

  it('A+ and A− step font within 14 to 22', async () => {
    const user = userEvent.setup()
    render(<Bar mode="mini" />)
    await user.click(screen.getByRole('button', { name: 'A+' }))
    await waitFor(() => expect(screen.getByTestId('font')).toHaveTextContent('18'))
    expect((await db.settings.get('app'))?.font_size).toBe(18)

    await user.click(screen.getByRole('button', { name: 'A+' }))
    await user.click(screen.getByRole('button', { name: 'A+' }))
    await waitFor(() => expect(screen.getByTestId('font')).toHaveTextContent('22'))
    expect(screen.getByRole('button', { name: 'A+' })).toBeDisabled()
    expect((await db.settings.get('app'))?.font_size).toBe(22)

    for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: 'A−' }))
    await waitFor(() => expect(screen.getByTestId('font')).toHaveTextContent('14'))
    expect(screen.getByRole('button', { name: 'A−' })).toBeDisabled()
    expect((await db.settings.get('app'))?.font_size).toBe(14)
  })

  it('Grade button opens grid', async () => {
    const onOpenGrid = vi.fn()
    render(<Bar mode="mini" onOpenGrid={onOpenGrid} />)
    await userEvent.click(screen.getByRole('button', { name: 'Grade' }))
    expect(onOpenGrid).toHaveBeenCalledTimes(1)
  })
})
