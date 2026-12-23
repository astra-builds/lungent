'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUp,
  Brain,
  CheckCircle2,
  Download,
  FileText,
  HeartPulse,
  HelpCircle,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  Scale,
  Shield,
  ShieldAlert,
  Stethoscope,
  User,
  Wind,
} from 'lucide-react'
import { analyzePatient, downloadReport, getBackendUrl, type AnalyzeResponse, type PatientInput } from '@/lib/backend-api'
import { Header } from '@/components/layouts/header'
import { Footer } from '@/components/layouts/footer'
import { SectionContainer } from '@/components/layouts/section-container'
import { AILoadingSequence } from '@/components/ai-assessment/ai-loading-sequence'
import { InteractiveUserGuide } from '@/components/shared/interactive-user-guide'
import { resetAmbient, setAmbient } from '@/experience/store'
import { ResultAdvisor } from '@/modules/assistant/components/result-advisor'
import '@/modules/assistant/components/assistant.css'
import { buildResultContext } from '@/modules/assistant/build-context'

// Types
interface FormData {
  age: number
  sex: number
  weightKg: number
  heightCm: number
  bmi: number
  packYears: number
  packsPerDay: number
  yearsSmoked: number
  respBurden: boolean
  asthma: boolean
  copd: boolean
  chronicBronchitis: boolean
  emphysema: boolean
  chronicBurden: boolean
  heartAttack: boolean
  chd: boolean
  angina: boolean
  stroke: boolean
  diabetes: boolean
  lowAccess: boolean
  state: string
}

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
  'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina',
  'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island',
  'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
  'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'
]

// Plain-English Tiers for Patients & Non-technical Users
const TIER_CONFIG = {
  'REFER': {
    label: 'High Risk',
    sublabel: 'See a lung specialist (Pulmonologist) as soon as possible.',
    color: 'text-rose-700 dark:text-rose-400',
    bg: 'bg-rose-50/80 dark:bg-rose-950/30',
    border: 'border-rose-200 dark:border-rose-900/60',
    icon: ShieldAlert,
    barColor: 'bg-rose-600 dark:bg-rose-500',
    badgeText: 'High Risk',
  },
  'REVIEW': {
    label: 'Moderate Risk',
    sublabel: 'Discuss these results with your primary care doctor.',
    color: 'text-amber-800 dark:text-amber-300',
    bg: 'bg-amber-50/80 dark:bg-amber-950/30',
    border: 'border-amber-200 dark:border-amber-900/60',
    icon: AlertTriangle,
    barColor: 'bg-amber-500 dark:bg-amber-400',
    badgeText: 'Moderate Risk',
  },
  'RULE-OUT': {
    label: 'Low Risk',
    sublabel: 'No immediate action needed. Continue routine checkups.',
    color: 'text-teal-800 dark:text-teal-300',
    bg: 'bg-teal-50/80 dark:bg-teal-950/30',
    border: 'border-teal-200 dark:border-teal-900/60',
    icon: CheckCircle2,
    barColor: 'bg-teal-600 dark:bg-teal-500',
    badgeText: 'Low Risk',
  },
}

function RiskGauge({ score, tier }: { score: number; tier: string }) {
  const pct = Math.min(100, Math.max(0, score * 100))
  const cfg = TIER_CONFIG[tier as keyof typeof TIER_CONFIG] ?? TIER_CONFIG['REVIEW']
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3 text-xs text-muted-foreground">
        <span>Estimated Pulmonary Risk Score</span>
        <span className={`font-extrabold text-4xl leading-none tabular-nums [font-stretch:80%] ${cfg.color}`}>{(score * 100).toFixed(1)}%</span>
      </div>
      <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${cfg.barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground font-medium">
        <span>Low Risk</span>
        <span>Moderate Risk</span>
        <span>High Risk</span>
      </div>
    </div>
  )
}

function ShapChart({ items }: { items: Array<{ feature: string; label: string; value?: number; shap_value?: number; impact?: number; direction: string }> }) {
  if (!items?.length) return null
  const getItemVal = (i: { value?: number; shap_value?: number; impact?: number }) =>
    typeof i.value === 'number' ? i.value : typeof i.shap_value === 'number' ? i.shap_value : (i.impact ?? 0)
  const max = Math.max(...items.map(i => Math.abs(getItemVal(i))), 0.001)
  return (
    <div className="space-y-2.5">
      {items.slice(0, 7).map((item, i) => {
        const val = getItemVal(item)
        const pct = (Math.abs(val) / max) * 100
        const isIncrease = item.direction === 'increases' || item.direction === 'risk' || val > 0
        return (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-36 truncate text-muted-foreground shrink-0 text-right font-medium">{item.label || item.feature}</span>
            <div className="flex-1 relative h-5 flex items-center">
              <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full ${isIncrease ? 'bg-rose-600 dark:bg-rose-500' : 'bg-teal-600 dark:bg-teal-500'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
            <span className={`w-14 text-right font-bold shrink-0 ${isIncrease ? 'text-rose-700 dark:text-rose-400' : 'text-teal-700 dark:text-teal-400'}`}>
              {isIncrease ? '+' : '-'}{(Math.abs(val) * 100).toFixed(1)}%
            </span>
          </div>
        )
      })}
    </div>
  )
}

export function AIAssessmentClient() {
  // Unit Toggles State
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg')
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft'>('cm')

  // Controlled input states for real-time conversion
  const [weightInput, setWeightInput] = useState<number | string>(75)
  const [heightCmInput, setHeightCmInput] = useState<number | string>(172)
  const [heightFeetInput, setHeightFeetInput] = useState<number | string>(5)
  const [heightInchesInput, setHeightInchesInput] = useState<number | string>(8)

  // Tooltip state for Comorbidities helper guide
  const [showHelpGuide, setShowHelpGuide] = useState(false)

  const [form, setForm] = useState<FormData>({
    age: 55,
    sex: 1,
    weightKg: 75.0,
    heightCm: 172,
    bmi: 25.4,
    packYears: 20,
    packsPerDay: 1,
    yearsSmoked: 20,
    respBurden: false,
    asthma: false,
    copd: false,
    chronicBronchitis: false,
    emphysema: false,
    chronicBurden: false,
    heartAttack: false,
    chd: false,
    angina: false,
    stroke: false,
    diabetes: false,
    lowAccess: false,
    state: 'Ohio',
  })

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalyzeResponse | null>(null)
  // The answers as they were when the assessment ran, so later edits cannot change what the assistant is told.
  const [submittedForm, setSubmittedForm] = useState<FormData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const resultRef = useRef<HTMLDivElement>(null)

  // Smooth scroll down to result when ready
  useEffect(() => {
    if (result && resultRef.current) {
      const timer = setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [result])

  // Real-Time Metric Conversions for Weight & Height
  const currentWeightKg = useMemo(() => {
    const raw = typeof weightInput === 'number' ? weightInput : parseFloat(String(weightInput))
    const val = isNaN(raw) ? 0 : raw
    if (weightUnit === 'lbs') {
      return val * 0.45359237
    }
    return val
  }, [weightInput, weightUnit])

  const currentHeightM = useMemo(() => {
    if (heightUnit === 'ft') {
      const rawFt = typeof heightFeetInput === 'number' ? heightFeetInput : parseFloat(String(heightFeetInput))
      const rawIn = typeof heightInchesInput === 'number' ? heightInchesInput : parseFloat(String(heightInchesInput))
      const ft = isNaN(rawFt) ? 0 : rawFt
      const inch = isNaN(rawIn) ? 0 : rawIn
      const totalInches = ft * 12 + inch
      return (totalInches * 2.54) / 100
    }
    const rawCm = typeof heightCmInput === 'number' ? heightCmInput : parseFloat(String(heightCmInput))
    const cm = isNaN(rawCm) ? 0 : rawCm
    return cm / 100
  }, [heightCmInput, heightFeetInput, heightInchesInput, heightUnit])

  // Real-Time Dynamic BMI: BMI = Weight (kg) / (Height (m))^2
  const calculatedBmi = useMemo(() => {
    if (currentWeightKg <= 0 || currentHeightM <= 0) return 25.0
    const rawBmi = currentWeightKg / (currentHeightM * currentHeightM)
    return Math.round(rawBmi * 10) / 10
  }, [currentWeightKg, currentHeightM])

  // Real-Time Dynamic Pack-Years: Pack-Years = Packs per day * Years smoked
  const calculatedPackYears = useMemo(() => {
    const ppd = Math.max(0, form.packsPerDay || 0)
    const yrs = Math.max(0, form.yearsSmoked || 0)
    return Math.round(ppd * yrs * 10) / 10
  }, [form.packsPerDay, form.yearsSmoked])

  // Synchronize dynamic calculations into form state
  useEffect(() => {
    setForm(prev => {
      const newWeightKg = Math.round(currentWeightKg * 10) / 10
      const newHeightCm = Math.round(currentHeightM * 100)
      if (
        prev.weightKg === newWeightKg &&
        prev.heightCm === newHeightCm &&
        prev.bmi === calculatedBmi &&
        prev.packYears === calculatedPackYears
      ) {
        return prev
      }
      return {
        ...prev,
        weightKg: newWeightKg,
        heightCm: newHeightCm,
        bmi: calculatedBmi,
        packYears: calculatedPackYears,
      }
    })
  }, [currentWeightKg, currentHeightM, calculatedBmi, calculatedPackYears])

  // Unit switch handlers with instant value conversion
  function handleWeightUnitChange(newUnit: 'kg' | 'lbs') {
    if (newUnit === weightUnit) return
    const raw = typeof weightInput === 'number' ? weightInput : parseFloat(String(weightInput))
    const currentNum = isNaN(raw) ? 75 : raw
    if (newUnit === 'lbs') {
      const inLbs = Math.round(currentNum * 2.2046226 * 10) / 10
      setWeightInput(inLbs)
    } else {
      const inKg = Math.round((currentNum / 2.2046226) * 10) / 10
      setWeightInput(inKg)
    }
    setWeightUnit(newUnit)
  }

  function handleHeightUnitChange(newUnit: 'cm' | 'ft') {
    if (newUnit === heightUnit) return
    if (newUnit === 'ft') {
      const rawCm = typeof heightCmInput === 'number' ? heightCmInput : parseFloat(String(heightCmInput))
      const cm = isNaN(rawCm) ? 172 : rawCm
      const totalInches = Math.round(cm / 2.54)
      setHeightFeetInput(Math.floor(totalInches / 12))
      setHeightInchesInput(totalInches % 12)
    } else {
      const rawFt = typeof heightFeetInput === 'number' ? heightFeetInput : parseFloat(String(heightFeetInput))
      const rawIn = typeof heightInchesInput === 'number' ? heightInchesInput : parseFloat(String(heightInchesInput))
      const ft = isNaN(rawFt) ? 5 : rawFt
      const inch = isNaN(rawIn) ? 8 : rawIn
      const cm = Math.round((ft * 12 + inch) * 2.54)
      setHeightCmInput(cm)
    }
    setHeightUnit(newUnit)
  }

  // BMI Category & Visual Positioning
  const bmiCategory = useMemo(() => {
    if (calculatedBmi < 18.5) {
      return {
        label: 'Underweight',
        range: '< 18.5',
        color: 'text-slate-600 dark:text-slate-400',
        badgeBg: 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300',
        dotColor: 'bg-slate-500 ring-slate-300',
      }
    }
    if (calculatedBmi <= 24.9) {
      return {
        label: 'Normal Weight',
        range: '18.5 - 24.9',
        color: 'text-teal-700 dark:text-teal-400',
        badgeBg: 'bg-teal-50 dark:bg-teal-950/50 border-teal-300 dark:border-teal-800 text-teal-800 dark:text-teal-300',
        dotColor: 'bg-teal-600 ring-teal-300',
      }
    }
    if (calculatedBmi <= 29.9) {
      return {
        label: 'Overweight',
        range: '25.0 - 29.9',
        color: 'text-amber-700 dark:text-amber-400',
        badgeBg: 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300',
        dotColor: 'bg-amber-500 ring-amber-300',
      }
    }
    return {
      label: 'Obese',
      range: '≥ 30.0',
      color: 'text-rose-700 dark:text-rose-400',
      badgeBg: 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300',
      dotColor: 'bg-rose-600 ring-rose-300',
    }
  }, [calculatedBmi])

  const bmiPercent = Math.min(Math.max(((calculatedBmi - 15) / (40 - 15)) * 100, 0), 100)

  // Pack-Years Category & Visual Positioning
  const isHighRiskSmoker = calculatedPackYears >= 20
  const packYearsPercent = Math.min(Math.max((calculatedPackYears / 60) * 100, 0), 100)

  // The background lungs mirror what is on screen. Display only: nothing here
  // feeds the assessment or changes its result.
  useEffect(() => {
    setAmbient({
      soot: Math.min(1, calculatedPackYears / 55),
      thinking: loading,
      tier: !loading && result ? (result.prediction.tier as 'RULE-OUT' | 'REVIEW' | 'REFER') : null,
    })
  }, [calculatedPackYears, loading, result])
  useEffect(() => resetAmbient, [])

  function update<K extends keyof FormData>(key: K, val: FormData[K]) {
    setForm(prev => ({ ...prev, [key]: val }))
  }

  async function handleSubmit() {
    setLoading(true)
    setError(null)
    setResult(null)

    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 120)

    const targetUrl = getBackendUrl()
    console.log('[Lungent Assessment] Target Backend API URL:', targetUrl)

    const input: PatientInput = {
      age: form.age,
      sex: form.sex,
      bmi: form.bmi,
      pack_years: form.packYears,
      packs_per_day: form.packsPerDay,
      years_smoked: form.yearsSmoked,
      resp_burden: form.respBurden || form.asthma || form.copd || form.chronicBronchitis || form.emphysema,
      asthma: form.asthma,
      copd: form.copd || form.chronicBronchitis || form.emphysema,
      chronic_burden: form.chronicBurden || form.heartAttack || form.chd || form.angina || form.stroke || form.diabetes,
      heart_attack: form.heartAttack,
      chd: form.chd || form.angina,
      stroke: form.stroke,
      diabetes: form.diabetes,
      low_access: form.lowAccess,
      state: form.state,
    }

    try {
      console.log('[Lungent Assessment] Initiating AI stratification request with input:', input)
      const res = await analyzePatient(input)
      setSubmittedForm({ ...form })
      setResult(res)
    } catch (e: unknown) {
      console.error('AI API Error Details:', e)
      const errorMessage =
        e instanceof Error
          ? e.message
          : 'Failed to connect to the AI model. Please verify the backend service is running and reachable.'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  async function handleDownloadReport() {
    if (!result) return
    setDownloading(true)
    try {
      const input: PatientInput = {
        age: form.age,
        sex: form.sex,
        bmi: form.bmi,
        pack_years: form.packYears,
        packs_per_day: form.packsPerDay,
        years_smoked: form.yearsSmoked,
        resp_burden: form.respBurden || form.asthma || form.copd || form.chronicBronchitis || form.emphysema,
        asthma: form.asthma,
        copd: form.copd || form.chronicBronchitis || form.emphysema,
        chronic_burden: form.chronicBurden || form.heartAttack || form.chd || form.angina || form.stroke || form.diabetes,
        heart_attack: form.heartAttack,
        chd: form.chd || form.angina,
        stroke: form.stroke,
        diabetes: form.diabetes,
        low_access: form.lowAccess,
        state: form.state,
      }
      const blob = await downloadReport(input)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `Lungent_Clinical_Report_${Date.now()}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e: unknown) {
      console.error('[Lungent Report Download Error]', e)
      setError('PDF report download failed: ' + (e instanceof Error ? e.message : 'Unknown error occurred'))
    } finally {
      setDownloading(false)
    }
  }

  // Sanitized clinical summary with decimal overflow protection
  const cleanClinicalSummary = useMemo(() => {
    if (!result?.summary) return ''
    return result.summary.replace(/(\d+\.\d{2,})/g, (m) => Number(m).toFixed(1))
  }, [result?.summary])

  const advisorContext = useMemo(() => (result && submittedForm ? buildResultContext({ form: submittedForm, prediction: result.prediction }) : null), [submittedForm, result])

  const tierCfg = result ? (TIER_CONFIG[result.prediction.tier as keyof typeof TIER_CONFIG] ?? TIER_CONFIG['REVIEW']) : null
  const TierIcon = tierCfg?.icon ?? Shield

  return (
    <div className="relative flex min-h-screen flex-col xp-shell selection:bg-primary/20">
      {/* Calm Clinical Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none overflow-hidden -z-10 opacity-40">
        <div className="absolute top-10 left-1/4 w-96 h-96 rounded-full bg-teal-600/10 dark:bg-teal-500/10 blur-3xl animate-lung-breathe" />
        <div
          className="absolute top-28 right-1/4 w-80 h-80 rounded-full bg-slate-300/20 dark:bg-slate-700/15 blur-3xl animate-lung-breathe"
          style={{ animationDelay: '3.5s' }}
        />
      </div>

      <Header />
      <p className="xp-caption" aria-hidden="true">
        {result && !loading
          ? 'The lungs behind take the colour of your result level.'
          : 'Amber shading on the lungs illustrates your pack-years.'}
      </p>
      <main className="flex-1 py-10 sm:py-14">
        <SectionContainer size="lg" className="xl:max-w-[1600px] xl:px-[7vw]">

          {/* Page Header */}
          <div className="mb-10 space-y-4">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35 }}
            >
              <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors">
                <ArrowLeft className="size-3.5" /> Back to Home
              </Link>
            </motion.div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4.5">
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45 }}
                className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-2xs"
              >
                <Brain className="size-7" />
              </motion.div>

              <div className="space-y-1">
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary border border-primary/20 mb-1"
                >
                  <Activity className="size-3.5 animate-pulse" />
                  <span>Clinical Decision Support Engine</span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.08 }}
                  className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground font-sans leading-[1.12]"
                >
                  AI Risk <span className="text-primary">Assessment</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.16 }}
                  className="text-base sm:text-lg text-slate-600 dark:text-slate-300"
                >
                  Calibrated Clinical Decision Support · Multi-Factor Non-Imaging Risk Stratification
                </motion.p>
              </div>
            </div>
          </div>

          {/* Warning Banner */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.18 }}
            className="max-w-3xl mx-auto xl:mx-0 xl:max-w-[44rem] rounded-2xl border border-amber-300/80 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-5 flex gap-3.5 shadow-xs mb-8"
          >
            <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-sm sm:text-[15px] text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Research Tool - Not Medical Diagnosis.</strong> This AI assessment uses an interpretable ensemble model for educational risk stratification. It cannot confirm or exclude lung cancer. All results must be reviewed by a qualified healthcare professional before clinical decisions are made.
            </p>
          </motion.div>

          {/* Continuous Vertically Stacked Form */}
          <div className="max-w-3xl mx-auto xl:mx-0 xl:max-w-[44rem] space-y-8">

            {/* SECTION 1: Patient Demographics */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.45 }}
              className="rounded-[2rem] border border-border bg-card p-6 sm:p-8 space-y-6 shadow-[0_34px_70px_-48px_rgb(4_8_40/0.7)]"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <User className="size-5" />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">Basic Information</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground font-normal mt-0.5">
                    Age, biological sex, height, weight, and BMI.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Age */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Age (years)</label>
                  <input
                    type="number"
                    min={18}
                    max={120}
                    value={form.age}
                    onChange={e => update('age', +e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                  />
                </div>

                {/* Biological Sex */}
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">Biological Sex</label>
                  <select
                    value={form.sex}
                    onChange={e => update('sex', +e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                  >
                    <option value={1}>Male</option>
                    <option value={2}>Female</option>
                  </select>
                </div>

                {/* Weight Input with Unit Toggle */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-foreground">Weight</label>
                    <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => handleWeightUnitChange('kg')}
                        className={`px-2.5 py-1 rounded-md transition-colors ${weightUnit === 'kg' ? 'bg-white dark:bg-slate-700 text-foreground shadow-xs' : 'text-slate-500 hover:text-foreground'}`}
                      >
                        kg
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWeightUnitChange('lbs')}
                        className={`px-2.5 py-1 rounded-md transition-colors ${weightUnit === 'lbs' ? 'bg-white dark:bg-slate-700 text-foreground shadow-xs' : 'text-slate-500 hover:text-foreground'}`}
                      >
                        lbs
                      </button>
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      step={0.5}
                      min={20}
                      max={500}
                      value={weightInput}
                      onChange={e => setWeightInput(e.target.value)}
                      className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 pr-12 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                    />
                    <span className="absolute right-3.5 text-xs font-bold text-slate-400 uppercase pointer-events-none">
                      {weightUnit}
                    </span>
                  </div>
                </div>

                {/* Height Input with Unit Toggle */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-semibold text-foreground">Height</label>
                    <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => handleHeightUnitChange('cm')}
                        className={`px-2.5 py-1 rounded-md transition-colors ${heightUnit === 'cm' ? 'bg-white dark:bg-slate-700 text-foreground shadow-xs' : 'text-slate-500 hover:text-foreground'}`}
                      >
                        cm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHeightUnitChange('ft')}
                        className={`px-2.5 py-1 rounded-md transition-colors ${heightUnit === 'ft' ? 'bg-white dark:bg-slate-700 text-foreground shadow-xs' : 'text-slate-500 hover:text-foreground'}`}
                      >
                        ft / in
                      </button>
                    </div>
                  </div>

                  {heightUnit === 'cm' ? (
                    <div className="relative flex items-center">
                      <input
                        type="number"
                        min={50}
                        max={250}
                        value={heightCmInput}
                        onChange={e => setHeightCmInput(e.target.value)}
                        className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 pr-12 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                      />
                      <span className="absolute right-3.5 text-xs font-bold text-slate-400 uppercase pointer-events-none">
                        cm
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          min={2}
                          max={8}
                          value={heightFeetInput}
                          onChange={e => setHeightFeetInput(e.target.value)}
                          className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 pr-10 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                        />
                        <span className="absolute right-3 text-xs font-bold text-slate-400 pointer-events-none">
                          ft
                        </span>
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          min={0}
                          max={11}
                          value={heightInchesInput}
                          onChange={e => setHeightInchesInput(e.target.value)}
                          className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 pr-10 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                        />
                        <span className="absolute right-3 text-xs font-bold text-slate-400 pointer-events-none">
                          in
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Computed BMI Display */}
                <div className="sm:col-span-2 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Scale className="size-4.5 text-primary" />
                      <span className="text-sm font-bold text-foreground">Calculated Body Mass Index (BMI)</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300">
                        Read-Only
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${bmiCategory.badgeBg}`}>
                        {bmiCategory.label}
                      </span>
                      <span className="text-2xl font-black text-foreground">
                        {calculatedBmi.toFixed(1)}{' '}
                        <span className="text-sm font-semibold text-muted-foreground">kg/m²</span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pointer-events-none select-none" aria-hidden="true">
                    <div className="relative w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="absolute inset-0 flex w-full h-full">
                        <div style={{ width: '14%' }} className="bg-slate-400/80" />
                        <div style={{ width: '26%' }} className="bg-teal-600/85" />
                        <div style={{ width: '20%' }} className="bg-amber-500/85" />
                        <div style={{ width: '40%' }} className="bg-rose-600/85" />
                      </div>
                    </div>

                    <div className="relative w-full h-5">
                      <div
                        className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300 ease-out"
                        style={{ left: `${bmiPercent}%` }}
                      >
                        <div className={`size-4.5 rounded-full border-2 border-white dark:border-slate-900 shadow-md ${bmiCategory.dotColor} ring-2`} />
                      </div>
                    </div>

                    <div className="grid grid-cols-4 text-center text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 pt-0.5">
                      <span className={calculatedBmi < 18.5 ? 'font-bold text-slate-700 dark:text-slate-300' : ''}>Underweight (&lt;18.5)</span>
                      <span className={calculatedBmi >= 18.5 && calculatedBmi <= 24.9 ? 'font-bold text-teal-700 dark:text-teal-300' : ''}>Normal (18.5-24.9)</span>
                      <span className={calculatedBmi >= 25 && calculatedBmi <= 29.9 ? 'font-bold text-amber-700 dark:text-amber-300' : ''}>Overweight (25-29.9)</span>
                      <span className={calculatedBmi >= 30 ? 'font-bold text-rose-700 dark:text-rose-300' : ''}>Obese (&ge;30)</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* SECTION 2: Smoking History */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.45 }}
              className="rounded-[2rem] border border-border bg-card p-6 sm:p-8 space-y-6 shadow-[0_34px_70px_-48px_rgb(4_8_40/0.7)]"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <Wind className="size-5" />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">Smoking History</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground font-normal mt-0.5">
                    Cumulative tobacco inhalation, packs per day, and smoking duration.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Packs per day</label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      step={0.25}
                      value={form.packsPerDay}
                      onChange={e => update('packsPerDay', Math.max(0, +e.target.value))}
                      className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-foreground">Years smoked</label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={form.yearsSmoked}
                      onChange={e => update('yearsSmoked', Math.max(0, +e.target.value))}
                      className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                    />
                  </div>
                </div>

                {/* Computed Pack-Years Display */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Wind className="size-4.5 text-primary" />
                        <span className="text-sm font-bold text-foreground">Cumulative Exposure (Pack-Years)</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300">
                          Read-Only
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground pt-1">
                        Dynamic formula: ({form.packsPerDay} packs/day) × ({form.yearsSmoked} years) = {calculatedPackYears.toFixed(1)} pack-years
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${isHighRiskSmoker ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300' : 'bg-teal-50 dark:bg-teal-950/50 border-teal-300 dark:border-teal-800 text-teal-700 dark:text-teal-300'}`}>
                        {isHighRiskSmoker ? 'High Risk (≥ 20 py)' : 'Below Threshold (< 20 py)'}
                      </span>
                      <span className={`text-2xl font-black ${isHighRiskSmoker ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'}`}>
                        {calculatedPackYears.toFixed(1)} <span className="text-sm font-semibold text-muted-foreground">py</span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pointer-events-none select-none" aria-hidden="true">
                    <div className="relative w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="absolute inset-0 flex w-full h-full">
                        <div style={{ width: '33.33%' }} className="bg-teal-700/20 dark:bg-teal-900/30" />
                        <div style={{ width: '66.67%' }} className="bg-rose-700/20 dark:bg-rose-900/30" />
                      </div>
                      <div
                        className={`h-full transition-all duration-300 ease-out ${isHighRiskSmoker ? 'bg-rose-700 dark:bg-rose-600' : 'bg-teal-700 dark:bg-teal-600'}`}
                        style={{ width: `${packYearsPercent}%` }}
                      />
                    </div>

                    <div className="relative w-full h-5">
                      <div className="absolute top-0 -translate-x-1/2 flex flex-col items-center" style={{ left: '33.33%' }}>
                        <div className="w-0.5 h-3 bg-slate-400 dark:bg-slate-500" />
                      </div>

                      <div
                        className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300 ease-out"
                        style={{ left: `${packYearsPercent}%` }}
                      >
                        <div className={`size-4.5 rounded-full border-2 border-white dark:border-slate-900 shadow-md ${isHighRiskSmoker ? 'bg-rose-700 ring-2 ring-rose-300' : 'bg-teal-700 ring-2 ring-teal-300'}`} />
                      </div>
                    </div>

                    <div className="flex justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 pt-0.5">
                      <span>0 py (Never Smoked)</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-400">20 py (USPSTF Screening Threshold)</span>
                      <span>40 py</span>
                      <span>60+ py</span>
                    </div>
                  </div>

                  <div className={`rounded-xl border p-4 text-sm font-medium ${isHighRiskSmoker ? 'border-amber-300 bg-amber-50/80 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200' : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300'}`}>
                    {isHighRiskSmoker
                      ? '⚠️ USPSTF High-Risk Screening Threshold Met (≥ 20 pack-years) - Clinical LDCT evaluation recommended.'
                      : `Current exposure: ${calculatedPackYears.toFixed(1)} pack-years - below the 20 pack-year LDCT screening threshold.`}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* SECTION 3: Comorbidities & Clinical History (Separated Individual Checkboxes + Help Guide) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.45 }}
              className="rounded-[2rem] border border-border bg-card p-6 sm:p-8 space-y-6 shadow-[0_34px_70px_-48px_rgb(4_8_40/0.7)]"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                    <HeartPulse className="size-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">Other Health Conditions</h2>
                      {/* Help Guide Tooltip '?' */}
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() => setShowHelpGuide(!showHelpGuide)}
                          onMouseEnter={() => setShowHelpGuide(true)}
                          onMouseLeave={() => setShowHelpGuide(false)}
                          aria-label="How to fill this section"
                          className="size-6 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-primary/15 text-slate-600 dark:text-slate-300 hover:text-primary flex items-center justify-center text-xs font-bold transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
                        >
                          <HelpCircle className="size-3.5" />
                        </button>
                        {showHelpGuide && (
                          <div className="absolute left-0 sm:left-auto sm:right-0 top-8 z-30 w-72 sm:w-80 p-3.5 rounded-2xl bg-popover border border-border shadow-xl text-xs sm:text-sm text-foreground leading-relaxed animate-in fade-in zoom-in-95 duration-150">
                            <p className="font-semibold text-primary mb-1">How to fill this section:</p>
                            <p className="text-muted-foreground">
                              Check the boxes for any conditions a doctor has officially diagnosed you with. If you aren&apos;t sure, leave them unchecked.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground font-normal mt-0.5">
                      Respiratory, cardiovascular, metabolic conditions, and health equity access.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-foreground">
                  Select all conditions officially diagnosed by a physician:
                </p>
                {[
                  { key: 'asthma', title: 'Asthma', medName: 'Physician-diagnosed asthma' },
                  { key: 'copd', title: 'COPD', medName: 'Chronic Obstructive Pulmonary Disease' },
                  { key: 'chronicBronchitis', title: 'Chronic Bronchitis', medName: 'Long-term ongoing cough and mucus' },
                  { key: 'emphysema', title: 'Emphysema', medName: 'Alveolar lung damage' },
                  { key: 'heartAttack', title: 'Heart Attack', medName: 'Myocardial Infarction' },
                  { key: 'chd', title: 'Coronary Heart Disease (CHD)', medName: 'Artery narrowing supplying heart muscle' },
                  { key: 'angina', title: 'Angina', medName: 'Chest discomfort caused by reduced blood flow' },
                  { key: 'stroke', title: 'Stroke', medName: 'Cerebrovascular Accident' },
                  { key: 'diabetes', title: 'Diabetes', medName: 'Type 1 or Type 2 Diabetes Mellitus' },
                  { key: 'lowAccess', title: 'Limited Healthcare Access', medName: 'Living in a rural or medically underserved area' },
                ].map(({ key, title, medName }) => (
                  <label
                    key={key}
                    className="flex items-start gap-3.5 p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 cursor-pointer hover:bg-primary/5 hover:border-primary/40 transition-all"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(form[key as keyof FormData])}
                      onChange={e => update(key as keyof FormData, e.target.checked as FormData[keyof FormData])}
                      className="rounded-md accent-primary size-5 mt-0.5 shrink-0"
                    />
                    <div className="space-y-0.5">
                      <span className="text-sm sm:text-base font-semibold text-foreground block">{title}</span>
                      <span className="text-xs text-muted-foreground block">{medName}</span>
                    </div>
                  </label>
                ))}
              </div>
            </motion.div>

            {/* SECTION 4: Location & Environmental Exposure */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.45 }}
              className="rounded-[2rem] border border-border bg-card p-6 sm:p-8 space-y-6 shadow-[0_34px_70px_-48px_rgb(4_8_40/0.7)]"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <MapPin className="size-5" />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">Where You Live</h2>
                  <p className="text-xs sm:text-sm text-muted-foreground font-normal mt-0.5">
                    5-year ambient air quality and PM2.5 exposure data.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-foreground">US State (for 5-year AQI &amp; PM2.5 environmental data)</label>
                  <select
                    value={form.state}
                    onChange={e => update('state', e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                  >
                    {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5 pt-1">
                    <Wind className="size-4 text-primary" />
                    <span>5-year ambient AQI and PM2.5 data integrated from EPA / Open-Meteo cache</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-2">
                  <p className="text-sm font-bold text-primary flex items-center gap-2">
                    <Info className="size-4" /> About the Pre-Screening Assessment Engine
                  </p>
                  <ul className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed">
                    <li>• Calibrated gradient-boosted decision ensemble (XGBoost, LightGBM, CatBoost)</li>
                    <li>• Game-theoretic feature attribution (Tree-SHAP) for transparent clinical explainability</li>
                    <li>• Multi-factor clinical risk scoring beyond rigid smoking-only criteria</li>
                    <li>• Aligned with USPSTF 2021 and NCCN preventive screening guidelines</li>
                  </ul>
                </div>
              </div>
            </motion.div>

            {/* Error Banner with Diagnostics & Retry */}
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="rounded-2xl border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-5 sm:p-6 space-y-3.5 shadow-sm"
              >
                <div className="flex items-start gap-3.5">
                  <div className="size-9 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldAlert className="size-5" />
                  </div>
                  <div className="space-y-2 flex-1 min-w-0">
                    <h4 className="text-base font-bold text-red-900 dark:text-red-200">
                      {error.includes('422') || error.toLowerCase().includes('validation')
                        ? 'Data Validation Failed (HTTP 422)'
                        : error.includes('Cannot connect') || error.toLowerCase().includes('network error')
                        ? 'Backend Connection Failed'
                        : 'AI Assessment Error'}
                    </h4>
                    <p className="text-sm text-red-800 dark:text-red-300 leading-relaxed break-words font-mono text-xs bg-red-100/70 dark:bg-red-900/30 p-3 rounded-xl border border-red-200/80 dark:border-red-800/40 select-all">
                      {error}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>Retry Request</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </motion.div>
            )}

            {/* RUN AI ASSESSMENT BUTTON */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
              className="pt-2"
            >
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="xp-cta w-full py-5 px-6 rounded-full text-lg font-bold hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-3 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="size-6 animate-spin" />
                    <span>Running AI Assessment...</span>
                  </>
                ) : (
                  <>
                    <Activity className="size-6" />
                    <span>Run AI Assessment</span>
                  </>
                )}
              </button>
            </motion.div>

            {/* RESULTS SECTION (OVERHAULED PER TASK 4) */}
            <div ref={resultRef} className="pt-2">
              <AnimatePresence mode="wait">
                {loading && (
                  <motion.div
                    key="ai-loading-sequence"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="pt-4"
                  >
                    <AILoadingSequence />
                  </motion.div>
                )}

                {!loading && result && tierCfg && (
                  <motion.div
                    key="ai-result-content"
                    initial={{ opacity: 0, y: 25 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="space-y-6 pt-4"
                  >
                    {/* TOP GROUP: Tier, Risk Score & AI Summary */}
                    <div className={`rounded-3xl border ${tierCfg.border} ${tierCfg.bg} p-7 sm:p-9 shadow-sm space-y-6`}>
                      <div className="flex items-start gap-5">
                        <div className={`size-14 rounded-2xl flex items-center justify-center ${tierCfg.bg} border ${tierCfg.border} shrink-0`}>
                          <TierIcon className={`size-8 ${tierCfg.color}`} />
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${tierCfg.border} bg-background/80 ${tierCfg.color}`}>
                            {tierCfg.badgeText}
                          </span>
                          <h2 className={`text-5xl sm:text-7xl font-extrabold leading-[0.95] [font-stretch:80%] tracking-tight ${tierCfg.color}`}>
                            {tierCfg.label}
                          </h2>
                          <p className="text-base sm:text-lg font-bold text-foreground">
                            {tierCfg.sublabel}
                          </p>
                        </div>
                      </div>

                      {/* Risk Gauge Bar */}
                      <div className="p-4 rounded-2xl bg-background/80 dark:bg-slate-900/60 border border-border/80">
                        <RiskGauge score={result.prediction.risk_score} tier={result.prediction.tier} />
                      </div>

                      {/* Prominent Classification & Final Recommendation */}
                      <div className="p-4 sm:p-5 rounded-2xl bg-background/90 dark:bg-slate-900/80 border border-border/80 space-y-2">
                        <p className="text-base font-bold text-foreground">
                          <strong>Key Takeaway:</strong> Lungent has classified your estimated pulmonary risk as{' '}
                          <span className={`font-black ${tierCfg.color}`}>{tierCfg.label.toUpperCase()}</span>.
                        </p>
                        <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                          <strong>Action Recommendation: </strong>
                          {result.prediction.recommendation}
                        </p>
                      </div>

                      {/* AI Clinical Summary (Integrated at top) */}
                      {cleanClinicalSummary && (
                        <div className="p-4 sm:p-5 rounded-2xl bg-background/80 dark:bg-slate-900/60 border border-border/80 space-y-2">
                          <div className="flex items-center gap-2 text-primary font-bold text-sm">
                            <Stethoscope className="size-4.5" />
                            <span>AI Clinical Summary</span>
                          </div>
                          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                            {cleanClinicalSummary}
                          </p>
                          <p className="text-[11px] text-muted-foreground pt-1">
                            Generated by calibrated clinical decision support engine
                          </p>
                        </div>
                      )}

                      {/* Uncertainty & Equity Flags */}
                      {result.prediction.uncertainty_flag && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200 font-medium">
                          ⚠️ High inter-model uncertainty detected - clinical review strongly recommended
                        </div>
                      )}
                      {result.prediction.equity_override && (
                        <div className="rounded-xl border border-slate-300 bg-slate-50 dark:bg-slate-900/40 px-4 py-3 text-sm text-slate-800 dark:text-slate-200 font-medium">
                          🛡️ Equity override applied - sensitivity floor constraint enforced for this demographic
                        </div>
                      )}
                    </div>

                    {/* A fresh result remounts the advisor, which starts a new conversation. */}
                    {advisorContext && (
                      <ResultAdvisor key={`${advisorContext.tier}-${advisorContext.scorePercent}-${advisorContext.profile.packYears}-${advisorContext.profile.ageBand}-${advisorContext.profile.bmi}`} context={advisorContext} />
                    )}

                    {/* TWO-COLUMN GRID BELOW TOP GROUP: SHAP + Environmental Data */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Column 1: SHAP Feature Attribution */}
                      <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-7 shadow-xs space-y-4">
                        <div className="flex items-center gap-2.5 border-b border-border/60 pb-3.5">
                          <Brain className="size-5 text-primary" />
                          <div>
                            <h3 className="text-base sm:text-lg font-bold text-foreground">Why did the AI give this result?</h3>
                            <p className="text-xs text-muted-foreground">Key health and lifestyle factors analyzed</p>
                          </div>
                        </div>

                        {/* Plain English SHAP Explanation Paragraph */}
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed p-3.5 rounded-xl bg-muted/40 border border-border/60">
                          This chart shows exactly how the AI reached its decision. Red bars mean that factor increased your risk. Green bars mean it decreased your risk.
                        </p>

                        <ShapChart items={result.prediction.shap_items ?? []} />

                        {(!result.prediction.shap_items?.length) && (
                          <p className="text-sm text-muted-foreground">Health factor breakdown analyzed by the risk assessment model.</p>
                        )}
                      </div>

                      {/* Column 2: Environmental Exposure Data */}
                      <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-7 shadow-xs space-y-4">
                        <div className="flex items-center gap-2.5 border-b border-border/60 pb-3.5">
                          <Wind className="size-5 text-primary" />
                          <div>
                            <h3 className="text-base sm:text-lg font-bold text-foreground">Where You Live</h3>
                            <p className="text-xs text-muted-foreground">5-year environmental air exposure ({form.state})</p>
                          </div>
                        </div>

                        {result.aqi.aqi_5yr !== null ? (
                          <div className="space-y-3.5 pt-1">
                            <div className="rounded-2xl border border-border/80 bg-muted/30 p-4 flex justify-between items-center">
                              <div>
                                <span className="text-xs sm:text-sm font-semibold text-muted-foreground block">5-Year Average AQI</span>
                                <span className="text-[11px] text-slate-500">Longitudinal Air Quality Index</span>
                              </div>
                              <span className="text-2xl sm:text-3xl font-black text-foreground">
                                {result.aqi.aqi_5yr?.toFixed(1)}
                              </span>
                            </div>

                            <div className="rounded-2xl border border-border/80 bg-muted/30 p-4 flex justify-between items-center">
                              <div>
                                <span className="text-xs sm:text-sm font-semibold text-muted-foreground block">5-Year PM2.5 Exposure</span>
                                <span className="text-[11px] text-slate-500">Fine Particulate Matter (μg/m³)</span>
                              </div>
                              <span className="text-2xl sm:text-3xl font-black text-foreground">
                                {result.aqi.pm25_5yr?.toFixed(2)}
                              </span>
                            </div>

                            <div className="p-3.5 rounded-xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-500/20 text-xs text-muted-foreground">
                              <span>Source: Historical EPA and Open-Meteo ambient observation cache</span>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">Environmental AQI data not available for this state.</p>
                        )}
                      </div>
                    </div>

                    {/* USPSTF GUIDELINES (LARGER FONT & INTRO TEXT) */}
                    {result.guidelines?.length > 0 && (
                      <div className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs space-y-4">
                        <div className="flex items-center gap-2.5 border-b border-border/60 pb-3.5">
                          <FileText className="size-5 text-primary" />
                          <h3 className="text-lg sm:text-xl font-bold text-foreground">Relevant Medical Guidelines (USPSTF)</h3>
                        </div>

                        <p className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-300">
                          Here are the official medical guidelines from the US Preventive Services Task Force (USPSTF) related to your result:
                        </p>

                        <div className="space-y-3 pt-1">
                          {result.guidelines.map((g, i) => (
                            <div key={i} className="rounded-2xl border border-border/80 bg-muted/30 p-4 sm:p-5 text-base sm:text-lg text-slate-700 dark:text-slate-200 leading-relaxed font-normal">
                              <span className="font-bold text-foreground">p.{g.page}: </span>{g.text}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Report Download Actions */}
                    <div className="flex flex-col sm:flex-row gap-4 pt-2">
                      <button
                        type="button"
                        onClick={handleDownloadReport}
                        disabled={downloading}
                        className="flex-1 flex items-center justify-center gap-2.5 rounded-2xl border border-primary/20 bg-primary px-6 py-4 text-base font-bold text-primary-foreground hover:bg-primary/95 hover:scale-[1.01] active:scale-[0.99] transition-all shadow-md hover:shadow-primary/25 disabled:opacity-60 cursor-pointer"
                      >
                        {downloading ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />}
                        Download Clinical PDF Report
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-6 py-4 text-base font-semibold hover:bg-muted hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                      >
                        <ArrowUp className="size-5" /> Back to Top
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResult(null)
                          setError(null)
                          setWeightUnit('kg')
                          setHeightUnit('cm')
                          setWeightInput(75)
                          setHeightCmInput(172)
                          setHeightFeetInput(5)
                          setHeightInchesInput(8)
                          setForm({
                            age: 55,
                            sex: 1,
                            weightKg: 75.0,
                            heightCm: 172,
                            bmi: 25.4,
                            packYears: 20,
                            packsPerDay: 1,
                            yearsSmoked: 20,
                            respBurden: false,
                            asthma: false,
                            copd: false,
                            chronicBronchitis: false,
                            emphysema: false,
                            chronicBurden: false,
                            heartAttack: false,
                            chd: false,
                            angina: false,
                            stroke: false,
                            diabetes: false,
                            lowAccess: false,
                            state: 'Ohio',
                          })
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-6 py-4 text-base font-semibold hover:bg-muted hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                      >
                        <RefreshCw className="size-5" /> Reset Form
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>

        </SectionContainer>
      </main>
      <Footer />
      <InteractiveUserGuide />
    </div>
  )
}
