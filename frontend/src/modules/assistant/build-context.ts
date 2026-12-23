// Turns the assessment form and the model's answer into the minimal summary the
// assistant is allowed to see. Structural types on purpose: this file reads the
// prediction result but does not depend on, or change, the prediction layer.
import { ageBand, TIERS, type ResultContext } from './result-context'

interface Shap {
  feature?: string
  label?: string
  value?: number
  shap_value?: number
  impact?: number
  direction?: string
}

export interface AssessmentFacts {
  form: {
    age: number
    sex: number
    bmi: number
    packYears: number
    packsPerDay: number
    yearsSmoked: number
    asthma: boolean
    copd: boolean
    chronicBronchitis: boolean
    emphysema: boolean
    heartAttack: boolean
    chd: boolean
    angina: boolean
    stroke: boolean
    diabetes: boolean
    lowAccess: boolean
  }
  prediction: { tier: string; risk_score: number; uncertainty_flag?: boolean; shap_items?: Shap[] | null }
}

const round = (n: number, places = 1) => Number(n.toFixed(places))

export function buildResultContext({ form, prediction }: AssessmentFacts): ResultContext | null {
  const tier = TIERS.find((t) => t === prediction.tier)
  if (!tier || !Number.isFinite(prediction.risk_score)) return null

  const raw = (prediction.shap_items ?? []).slice(0, 8).map((item) => {
    const value = typeof item.value === 'number' ? item.value : typeof item.shap_value === 'number' ? item.shap_value : (item.impact ?? 0)
    const raises = item.direction === 'increases' || item.direction === 'risk' || value > 0
    return { label: (item.label || item.feature || '').trim(), raises, weight: Math.abs(value) }
  })
  const total = raw.reduce((sum, f) => sum + f.weight, 0) || 1
  const factors = raw
    .filter((f) => f.label)
    .map((f) => ({ label: f.label, direction: f.raises ? ('raises' as const) : ('lowers' as const), share: round((f.weight / total) * 100) }))

  const conditions = [
    form.asthma && 'asthma',
    (form.copd || form.chronicBronchitis || form.emphysema) && 'COPD or chronic bronchitis',
    form.heartAttack && 'heart attack',
    (form.chd || form.angina) && 'coronary heart disease',
    form.stroke && 'stroke',
    form.diabetes && 'diabetes',
  ].filter(Boolean) as ResultContext['profile']['conditions']

  return {
    tier,
    scorePercent: round(Math.min(1, Math.max(0, prediction.risk_score)) * 100),
    uncertain: Boolean(prediction.uncertainty_flag),
    factors,
    profile: {
      ageBand: ageBand(form.age),
      sex: form.sex === 1 ? 'male' : 'female',
      bmi: round(Math.min(80, Math.max(10, form.bmi))),
      packYears: round(Math.min(250, Math.max(0, form.packYears))),
      packsPerDay: round(Math.min(10, Math.max(0, form.packsPerDay))),
      yearsSmoked: Math.round(Math.min(90, Math.max(0, form.yearsSmoked))),
      conditions,
      limitedCareAccess: form.lowAccess,
    },
  }
}
