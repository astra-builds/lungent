// What the assistant may know about a person's screening result.
//
// Privacy by construction: the shape below has no free text from the person and
// no identifier (no name, date of birth, place or contact). Ages are bands,
// conditions come from a fixed list, and factor names are cleaned. The server
// rebuilds the sentences itself, so nothing typed by a client reaches the
// model as an instruction.
import { z } from 'zod'

export const TIERS = ['RULE-OUT', 'REVIEW', 'REFER'] as const
export type Tier = (typeof TIERS)[number]

export const CONDITIONS = ['asthma', 'COPD or chronic bronchitis', 'heart attack', 'coronary heart disease', 'stroke', 'diabetes'] as const

const label = z
  .string()
  .max(60)
  .transform((s) => s.replace(/[^\p{L}\p{N} ()%/.,'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 48))
  .pipe(z.string().min(1))

export const ResultContextSchema = z.object({
  tier: z.enum(TIERS),
  scorePercent: z.number().min(0).max(100),
  uncertain: z.boolean(),
  factors: z
    .array(z.object({ label, direction: z.enum(['raises', 'lowers']), share: z.number().min(0).max(100) }))
    .max(8),
  profile: z.object({
    ageBand: z.string().regex(/^\d{2}-\d{2}$/),
    sex: z.enum(['male', 'female']),
    bmi: z.number().min(10).max(80),
    packYears: z.number().min(0).max(250),
    packsPerDay: z.number().min(0).max(10),
    yearsSmoked: z.number().min(0).max(90),
    conditions: z.array(z.enum(CONDITIONS)).max(CONDITIONS.length),
    limitedCareAccess: z.boolean(),
  }),
})

export type ResultContext = z.infer<typeof ResultContextSchema>

/** What the app itself already tells the person next to the score. */
export const TIER_ADVICE: Record<Tier, { name: string; next: string }> = {
  REFER: { name: 'High Risk', next: 'See a lung specialist (pulmonologist) as soon as possible.' },
  REVIEW: { name: 'Moderate Risk', next: 'Discuss these results with your primary care doctor.' },
  'RULE-OUT': { name: 'Low Risk', next: 'No immediate action needed. Continue routine checkups.' },
}

export const ageBand = (age: number): string => {
  const low = Math.min(95, Math.max(18, Math.floor(age / 5) * 5))
  return `${low}-${low + 4}`
}

/** The facts, as plain lines. Rebuilt on the server from validated values only. */
export function describeResult(c: ResultContext): string {
  const advice = TIER_ADVICE[c.tier]
  const p = c.profile
  const lines = [
    `Result shown to the person: ${advice.name} (${c.tier}), estimated pulmonary risk score ${c.scorePercent.toFixed(1)}%.`,
    `The app's own next step for this result: ${advice.next}`,
    c.uncertain ? 'The models disagreed more than usual on this person, so clinical review is strongly recommended.' : null,
    `About the person: age ${p.ageBand}, ${p.sex}, BMI ${p.bmi.toFixed(1)}.`,
    p.packYears > 0
      ? `Smoking history: ${p.packYears} pack-years (${p.packsPerDay} pack a day for ${p.yearsSmoked} years).`
      : 'Smoking history: none reported.',
    p.conditions.length ? `Reported conditions: ${p.conditions.join(', ')}.` : 'Reported conditions: none.',
    p.limitedCareAccess ? 'Reports limited access to healthcare.' : null,
    c.factors.length
      ? `Factors the model weighed most, with their relative share of the decision: ${c.factors.map((f) => `${f.label} (${f.direction} the score, ${f.share.toFixed(0)}%)`).join('; ')}.`
      : 'No factor breakdown was available.',
  ]
  return lines.filter(Boolean).join('\n')
}

/** Extra search words so guidance for this result is found even when the question is vague. */
export function guidanceQuery(c: ResultContext): string {
  const smoker = c.profile.packYears > 0
  const base = 'lung cancer screening low-dose CT who should be screened'
  if (c.tier === 'REFER') return `${base} see a doctor symptoms follow-up ${smoker ? 'smoking history quit' : ''}`
  if (c.tier === 'REVIEW') return `${base} talk to your doctor ${smoker ? 'quit smoking' : 'risk factors'}`
  return `lower your risk of lung cancer ${smoker ? 'quit smoking' : 'avoid smoke air pollution radon'}`
}

/** Suggested first questions, by result. */
export const SUGGESTIONS: Record<Tier, string[]> = {
  REFER: ['What should I do next with this result?', 'Why is my score so high?', 'What will a lung specialist do?', 'Does this mean I have cancer?'],
  REVIEW: ['What should I do based on my score?', 'Why did I get a moderate score?', 'What can I change to lower my risk?', 'What should I ask my doctor?'],
  'RULE-OUT': ['What does a low score mean?', 'Do I still need screening?', 'What can I do to keep my risk low?', 'Which factors affected my score?'],
}
