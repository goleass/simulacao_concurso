import { describe, expect, it } from 'vitest'
import type { Attempt } from '../db/db'
import { makeQuestion, makeStats } from '../engine/fixtures'
import type { FullScore, PercentScore } from '../engine/types'
import type { Question } from '../schemas/question'
import type { Profile } from '../schemas/profile'
import type { Topic } from '../schemas/topic'
import { gradeSeries, subjectPerformance, topicPerformance, weakestTopics } from './performance'

const profile: Profile = {
  id: 'p',
  name: 'P',
  board: 'B',
  duration_min: 60,
  min_total_points: 1,
  components: [
    { subject: 'portuguese', name: 'Língua Portuguesa', questions: 5, points: 1, min_correct: 1 },
    { subject: 'computing', name: 'Informática', questions: 5, points: 1, min_correct: 1 },
  ],
}
const topics: Topic[] = [
  { subject: 'portuguese', topic: 'syntax', name: 'Sintaxe' },
  { subject: 'portuguese', topic: 'punctuation', name: 'Pontuação' },
  { subject: 'computing', topic: 'email', name: 'E-mail' },
  { subject: 'logical_reasoning', topic: 'sets', name: 'Conjuntos' },
]
const q = (id: string, subject: Question['subject'], topic: string) =>
  makeQuestion({ id, subject, topic })
const bank = [
  q('p1', 'portuguese', 'syntax'),
  q('p2', 'portuguese', 'syntax'),
  q('p3', 'portuguese', 'punctuation'),
  q('c1', 'computing', 'email'),
  q('l1', 'logical_reasoning', 'sets'),
]
const st = (id: string, correct: number, wrong: number) => makeStats(id, { correct, wrong })

describe('subjectPerformance', () => {
  it('STD-30 subject percent is rounded correct over answers', () => {
    const rows = subjectPerformance(profile, bank, [st('p1', 1, 1), st('p2', 1, 0), st('c1', 1, 7)])
    expect(rows).toEqual([
      { subject: 'portuguese', name: 'Língua Portuguesa', answers: 3, percent: 67 },
      { subject: 'computing', name: 'Informática', answers: 8, percent: 13 },
    ])
  })

  it('STD-30 half percent rounds up', () => {
    // 1 of 8 = 12.5 -> 13 ; 3 of 8 = 37.5 -> 38
    const rows = subjectPerformance(profile, bank, [st('p1', 1, 7), st('c1', 3, 5)])
    expect(rows.map((r) => r.percent)).toEqual([13, 38])
  })

  it('STD-34 no answers yields sem dados', () => {
    const rows = subjectPerformance(profile, bank, [st('p1', 0, 2)])
    expect(rows).toEqual([
      { subject: 'portuguese', name: 'Língua Portuguesa', answers: 2, percent: 0 },
      { subject: 'computing', name: 'Informática', answers: 0, percent: null },
    ])
  })

  it('STD-38 stats of removed questions ignored', () => {
    const rows = subjectPerformance(profile, bank, [st('p1', 1, 1), st('gone', 0, 50)])
    expect(rows[0]).toEqual({ subject: 'portuguese', name: 'Língua Portuguesa', answers: 2, percent: 50 })
  })
})

describe('topicPerformance', () => {
  it('STD-31 topic percent with answer count', () => {
    const rows = topicPerformance(profile, topics, bank, [st('p1', 1, 1), st('p2', 2, 0), st('p3', 0, 1)])
    expect(rows).toEqual([
      { subject: 'portuguese', topic: 'syntax', name: 'Sintaxe', answers: 4, percent: 75 },
      { subject: 'portuguese', topic: 'punctuation', name: 'Pontuação', answers: 1, percent: 0 },
      { subject: 'computing', topic: 'email', name: 'E-mail', answers: 0, percent: null },
    ])
  })

  it('AD-006 answers on general_knowledge and other_municipal_law are ignored by subject and topic rows', () => {
    const extra = [q('g1', 'general_knowledge', 'current_affairs'), q('o1', 'other_municipal_law', 'codes_other')]
    const extraTopics: Topic[] = [
      ...topics,
      { subject: 'general_knowledge', topic: 'current_affairs', name: 'Atualidades' },
      { subject: 'other_municipal_law', topic: 'codes_other', name: 'Códigos' },
    ]
    const stats = [st('p1', 1, 0), st('g1', 0, 4), st('o1', 0, 4)]
    expect(subjectPerformance(profile, [...bank, ...extra], stats).map((r) => r.subject)).toEqual([
      'portuguese',
      'computing',
    ])
    expect(topicPerformance(profile, extraTopics, [...bank, ...extra], stats).map((r) => r.topic)).toEqual([
      'syntax',
      'punctuation',
      'email',
    ])
  })

  it('STD-34 topic with no answers yields sem dados and subjects outside the profile are left out', () => {
    const rows = topicPerformance(profile, topics, bank, [st('l1', 1, 0)])
    expect(rows.map((r) => [r.topic, r.percent])).toEqual([
      ['syntax', null],
      ['punctuation', null],
      ['email', null],
    ])
  })

  it('STD-38 stats of removed questions ignored', () => {
    const rows = topicPerformance(profile, topics, bank, [st('gone', 0, 9), st('c1', 1, 0)])
    expect(rows.find((r) => r.topic === 'email')).toEqual({
      subject: 'computing',
      topic: 'email',
      name: 'E-mail',
      answers: 1,
      percent: 100,
    })
    expect(rows.find((r) => r.topic === 'syntax')?.answers).toBe(0)
  })
})

describe('weakestTopics', () => {
  const row = (topic: string, name: string, correct: number, answers: number) => ({
    subject: 'portuguese' as const,
    topic,
    name,
    answers,
    percent: answers === 0 ? null : Math.round((100 * correct) / answers),
  })

  it('STD-32 weakest five with tie rule', () => {
    const rows = [
      row('t1', 'Zeta', 1, 2), // under 3 answers: excluded
      row('t2', 'Beta', 1, 4), // 25, 4
      row('t3', 'Alfa', 1, 4), // 25, 4  (ties t2: name wins)
      row('t4', 'Gama', 3, 12), // 25, 12 (ties: more answers first)
      row('t5', 'Delta', 0, 3), // 0
      row('t6', 'Epsilon', 2, 3), // 67
      row('t7', 'Eta', 3, 3), // 100
      row('t8', 'Teta', 2, 4), // 50
      row('t9', 'Sem', 0, 0), // no data
    ]
    expect(weakestTopics(rows).map((r) => r.topic)).toEqual(['t5', 't4', 't3', 't2', 't8'])
  })

  it('STD-32 topic with exactly three answers qualifies and fewer than five qualifying topics are all listed', () => {
    const rows = [row('a', 'A', 1, 3), row('b', 'B', 0, 2), row('c', 'C', 1, 4)]
    expect(weakestTopics(rows).map((r) => r.topic)).toEqual(['c', 'a'])
  })

  it('STD-32 no topic with three answers gives an empty list', () => {
    expect(weakestTopics([row('a', 'A', 0, 2), row('b', 'B', 0, 0)])).toEqual([])
  })
})

describe('gradeSeries', () => {
  const full = (total: number): FullScore => ({
    components: [],
    total,
    status: 'approved',
    reasons: [],
    missing: [],
  })
  const percent: PercentScore = { subjects: {}, overall: { correct: 1, total: 2, percent: 50 } }
  const attempt = (
    id: string,
    over: Partial<Attempt>,
  ): Attempt => ({
    id,
    profile_id: 'p',
    mode: 'full',
    started_at: 0,
    finished_at: 1,
    remaining_s: 0,
    items: [],
    current_index: 0,
    warnings: [],
    result: full(1),
    ...over,
  })

  it('STD-33 grade series ordered by finished_at', () => {
    const attempts = [
      attempt('late', { finished_at: 3000, result: full(60.5) }),
      attempt('early', { finished_at: 1000, result: full(42) }),
      attempt('mid', { finished_at: 2000, result: full(51.25) }),
      attempt('mini', { finished_at: 1500, mode: 'mini', result: percent }),
      attempt('practice', { finished_at: 1600, mode: 'practice', result: percent }),
      attempt('open', { finished_at: null, result: null }),
      attempt('other', { finished_at: 2500, profile_id: 'q', result: full(99) }),
    ]
    expect(gradeSeries(attempts, 'p')).toEqual([
      { attempt_id: 'early', finished_at: 1000, total: 42 },
      { attempt_id: 'mid', finished_at: 2000, total: 51.25 },
      { attempt_id: 'late', finished_at: 3000, total: 60.5 },
    ])
  })

  it('STD-33 no finished full attempt gives an empty series', () => {
    expect(gradeSeries([attempt('open', { finished_at: null, result: null })], 'p')).toEqual([])
  })
})
