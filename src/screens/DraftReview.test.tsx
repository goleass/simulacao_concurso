import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import DraftReview from './DraftReview'

vi.mock('@/data/bank', async (importActual) => {
  const { makeQuestion } = await import('@/engine/fixtures')
  return {
    ...(await importActual<typeof import('@/data/bank')>()),
    questions: [
      makeQuestion({
        id: 'd1',
        status: 'draft',
        subject: 'portuguese',
        topic: 'syntax',
        passage_id: 'p1',
        stem: 'Enunciado do rascunho 1',
        options: ['Opção zero', 'Opção um', 'Opção dois', 'Opção três'],
        answer: 1,
        explanation: 'Explicação do rascunho 1',
        references: ['Gramática X'],
        source: { type: 'generated' },
        updated_at: '2026-12-05',
      }),
      makeQuestion({ id: 'd2', status: 'draft', stem: 'Enunciado do rascunho 2', updated_at: '2026-12-05' }),
      makeQuestion({ id: 'd3', status: 'draft', stem: 'Enunciado do rascunho 3', updated_at: '2026-12-05' }),
      makeQuestion({ id: 'r1', status: 'reviewed', stem: 'Enunciado revisado' }),
    ],
    passages: [{ id: 'p1', title: 'Texto de apoio', content: 'Conteúdo do texto de apoio', source: 's' }],
    topics: [{ subject: 'portuguese', topic: 'syntax', name: 'Sintaxe' }],
  }
})

const show = () =>
  render(
    <MemoryRouter>
      <DraftReview />
    </MemoryRouter>,
  )

const options = () => within(screen.getByTestId('options')).getAllByRole('button')
const review = (id: string, date: string, decision: 'approve' | 'problem' = 'approve') =>
  db.reviews.put({ question_id: id, decision, comment: decision === 'problem' ? 'x' : '', date })

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('DraftReview', () => {
  it('STD-13 shows one draft with passage, options in file order and the correct one highlighted', async () => {
    show()

    expect(await screen.findByText('Enunciado do rascunho 1')).toBeInTheDocument()
    expect(screen.queryByText('Enunciado do rascunho 2')).not.toBeInTheDocument()
    expect(screen.queryByText('Enunciado revisado')).not.toBeInTheDocument()
    expect(screen.getByText('Língua Portuguesa')).toBeInTheDocument()
    expect(screen.getByText('Sintaxe')).toBeInTheDocument()
    expect(screen.getByText('Texto de apoio')).toBeInTheDocument()
    expect(screen.getByText('Conteúdo do texto de apoio')).toBeInTheDocument()
    expect(options().map((b) => b.textContent)).toEqual([
      'AOpção zero',
      'BOpção umCorreta',
      'COpção dois',
      'DOpção três',
    ])
    expect(options().map((b) => b.getAttribute('data-status'))).toEqual([null, 'correct', null, null])
    expect(screen.getByText('Explicação do rascunho 1')).toBeInTheDocument()
    expect(screen.getByText('Gramática X')).toBeInTheDocument()
    expect(screen.getByText('Questão inédita (gerada por IA)')).toBeInTheDocument()
  })

  it('STD-15 Aprovar saves the decision and shows the next draft', async () => {
    show()
    await screen.findByText('Enunciado do rascunho 1')

    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))

    expect(await screen.findByText('Enunciado do rascunho 2')).toBeInTheDocument()
    const [row] = await db.reviews.toArray()
    expect(row).toMatchObject({ question_id: 'd1', decision: 'approve', comment: '' })
  })

  it('STD-16 problem confirm disabled for blank comment', async () => {
    show()
    await screen.findByText('Enunciado do rascunho 1')

    await userEvent.click(screen.getByRole('button', { name: 'Tem problema' }))

    const dialog = await screen.findByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Confirmar' })
    expect(confirm).toBeDisabled()
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Comentário' }), '   ')
    expect(confirm).toBeDisabled()
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Comentário' }), 'Gabarito errado')
    expect(confirm).toBeEnabled()
    expect(await db.reviews.count()).toBe(0)
  })

  it('STD-17 confirming a problem saves the comment and shows the next draft', async () => {
    show()
    await screen.findByText('Enunciado do rascunho 1')
    await userEvent.click(screen.getByRole('button', { name: 'Tem problema' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Comentário' }), 'Gabarito errado')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByText('Enunciado do rascunho 2')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    const [row] = await db.reviews.toArray()
    expect(row).toMatchObject({ question_id: 'd1', decision: 'problem', comment: 'Gabarito errado' })
  })

  it('STD-19 shows pending and decided counts', async () => {
    await review('d3', '2026-12-09')
    show()

    expect(await screen.findByText('2 rascunhos pendentes')).toBeInTheDocument()
    expect(screen.getByText('1 decisão salva')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))

    expect(await screen.findByText('1 rascunho pendente')).toBeInTheDocument()
    expect(screen.getByText('2 decisões salvas')).toBeInTheDocument()
  })

  it('STD-19 a draft updated after its review is pending again', async () => {
    await review('d1', '2026-12-04', 'problem')
    await review('d2', '2026-12-05')
    await review('d3', '2026-12-06')
    show()

    expect(await screen.findByText('1 rascunho pendente')).toBeInTheDocument()
    expect(screen.getByText('Enunciado do rascunho 1')).toBeInTheDocument()
  })

  it('STD-20 empty state keeps export enabled with reviews', async () => {
    await review('d1', '2026-12-09')
    await review('d2', '2026-12-09')
    await review('d3', '2026-12-09', 'problem')
    show()

    expect(await screen.findByText('Nenhum rascunho para revisar.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aprovar' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar decisões' })).toBeEnabled()
    expect(screen.getByText('0 rascunhos pendentes')).toBeInTheDocument()
    expect(screen.getByText('3 decisões salvas')).toBeInTheDocument()
  })

  it('STD-22 export disabled with no reviews', async () => {
    show()

    expect(await screen.findByRole('button', { name: 'Exportar decisões' })).toBeDisabled()
    expect(screen.getByText('0 decisões salvas')).toBeInTheDocument()
  })
})
