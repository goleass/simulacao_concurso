import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeQuestion } from '@/engine/fixtures'
import type { Item } from '@/engine/types'
import { QuestionBody } from './QuestionBody'

const item = (option_order: number[], response: number | null = null): Item => ({
  question_id: 'q1',
  option_order,
  response,
  flagged: false,
})

describe('QuestionBody', () => {
  it('labels options A to E in option_order', () => {
    const question = makeQuestion({
      id: 'q1',
      options: ['zero', 'um', 'dois', 'tres', 'quatro'],
    })
    render(
      <QuestionBody
        question={question}
        item={item([3, 0, 4, 1, 2], 4)}
        fontSize={16}
        onSelect={() => {}}
      />,
    )
    const buttons = within(screen.getByTestId('options')).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual([
      'Atres',
      'Bzero',
      'Cquatro',
      'Dum',
      'Edois',
    ])
    // response 4 is the original index of "quatro", shown third
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false',
    ])
  })

  it('four options are labelled A to D', () => {
    const question = makeQuestion({ id: 'q1', options: ['a', 'b', 'c', 'd'] })
    render(
      <QuestionBody question={question} item={item([0, 1, 2, 3])} fontSize={16} onSelect={() => {}} />,
    )
    const buttons = within(screen.getByTestId('options')).getAllByRole('button')
    expect(buttons.map((b) => b.textContent?.[0])).toEqual(['A', 'B', 'C', 'D'])
  })

  it('image sits between stem and options', () => {
    const question = makeQuestion({ id: 'q1', image: '/img/q1.png' })
    render(
      <QuestionBody question={question} item={item([0, 1, 2, 3])} fontSize={16} onSelect={() => {}} />,
    )
    const stem = screen.getByTestId('stem')
    const image = screen.getByRole('img', { name: 'Imagem da questão' })
    const options = screen.getByTestId('options')
    expect(image).toHaveAttribute('src', '/img/q1.png')
    expect(stem.compareDocumentPosition(image) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(image.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('no passage panel without passage_id', () => {
    const question = makeQuestion({ id: 'q1', passage_id: null })
    const { unmount } = render(
      <QuestionBody question={question} item={item([0, 1, 2, 3])} fontSize={16} onSelect={() => {}} />,
    )
    expect(screen.queryByRole('button', { name: 'Mostrar texto' })).not.toBeInTheDocument()
    unmount()
    render(
      <QuestionBody
        question={makeQuestion({ id: 'q2', passage_id: 'p1' })}
        passage={{ id: 'p1', title: 'T', content: 'C', source: 'S' }}
        item={item([0, 1, 2, 3])}
        fontSize={16}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Mostrar texto' })).toBeInTheDocument()
  })
})
