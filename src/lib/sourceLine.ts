import type { Question } from '../schemas/question'

/** The pt-BR provenance line shown under a reviewed question. */
export const sourceLine = ({ source }: Question): string => {
  if (source.type === 'variation') return 'Variação de questão oficial'
  if (source.type === 'generated') return 'Questão inédita (gerada por IA)'
  return [
    source.board,
    source.agency,
    source.year,
    source.number === undefined ? undefined : `questão ${source.number}`,
  ]
    .filter((part) => part !== undefined)
    .join(' · ')
}
