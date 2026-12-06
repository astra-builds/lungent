'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  HeartPulse,
  Building2,
  Stethoscope,
  ShieldCheck,
  ArrowRight,
  ChevronRight,
  Activity,
  Sparkles,
} from 'lucide-react'
import { Header } from '@/components/layouts/header'
import { Footer } from '@/components/layouts/footer'
import { buttonVariants } from '@/components/ui/button'
import dynamic from 'next/dynamic'
import { useLanguage } from '@/i18n'
import { createClient } from '@/lib/supabase/client'
import { InteractiveUserGuide } from '@/components/shared/interactive-user-guide'
import { AirwayGauge, BreathControls, BreathHold, BreathingTitle, DiveStory, useSmoothScroll } from '@/experience/home-parts'
import '@/experience/home.css'

// Dynamic imports to optimize initial bundle size & defer client rendering
const ModelPerformanceSection = dynamic(
  () =>
    import('@/components/home/model-performance-section').then(
      (mod) => mod.ModelPerformanceSection
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-96 rounded-3xl bg-muted/20 animate-pulse my-12" />
    ),
  }
)

export function HomeClient() {
  const { dict } = useLanguage()
  useSmoothScroll()

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)

  // Verify authentication session
  useEffect(() => {
    let mounted = true

    function checkAuth() {
      if (typeof document === 'undefined') return
      const cookies = document.cookie.split(';').map((c) => c.trim())
      const demoCookie = cookies.find((c) => c.startsWith('lungent_auth_demo='))?.split('=')[1]
      const roleCookie = cookies.find((c) => c.startsWith('lungent_role='))?.split('=')[1]

      if (demoCookie === 'true' || roleCookie) {
        if (mounted) setIsAuthenticated(true)
      } else {
        if (mounted) setIsAuthenticated(false)
      }
    }

    checkAuth()

    const supabase = createClient()
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        if (session?.user) {
          setIsAuthenticated(true)
        } else if (
          typeof document !== 'undefined' &&
          document.cookie.indexOf('lungent_auth_demo=true') === -1 &&
          document.cookie.indexOf('lungent_role=') === -1
        ) {
          setIsAuthenticated(false)
        }
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        const hasCookies =
          typeof document !== 'undefined' &&
          (document.cookie.indexOf('lungent_auth_demo=true') !== -1 ||
            document.cookie.indexOf('lungent_role=') !== -1)
        setIsAuthenticated(!!session?.user || hasCookies)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const workspaceCards = [
    {
      title: dict.home.patientCardTitle,
      desc: dict.home.patientCardDesc,
      icon: HeartPulse,
      href: '/portal/patient',
    },
    {
      title: dict.home.chwCardTitle,
      desc: dict.home.chwCardDesc,
      icon: Building2,
      href: '/portal/community',
    },
    {
      title: dict.home.clinicianCardTitle,
      desc: dict.home.clinicianCardDesc,
      icon: Stethoscope,
      href: '/portal/clinician',
    },
    {
      title: dict.home.governanceCardTitle,
      desc: dict.home.governanceCardDesc,
      icon: ShieldCheck,
      href: '/portal/admin',
    },
  ]

  const stats = [
    { value: dict.home.stat1Value, label: dict.home.stat1Label },
    { value: dict.home.stat2Value, label: dict.home.stat2Label },
    { value: dict.home.stat3Value, label: dict.home.stat3Label },
  ]

  return (
    <div className="xp-home xp-shell relative flex min-h-screen flex-col">
      <Header />
      <AirwayGauge />

      <main className="flex-1">
        {/* 1. Opening: the lungs breathe beside the promise */}
        <section className="xp-hero" data-chapter="hero">
          <div className="xp-badge">
            <i aria-hidden="true" />
            <span>{dict.home.heroBadge}</span>
          </div>
          <BreathingTitle lines={[dict.home.heroTitlePrefix, dict.home.heroTitleHighlight, dict.home.heroTitleSuffix]} />
          <p className="xp-sub">{dict.home.heroDescription}</p>
          <div className="xp-actions">
            <Link href="/ai-assessment" className={buttonVariants({ size: 'xl', className: 'xp-cta text-base sm:text-lg' })}>
              <Activity className="size-5 shrink-0" />
              <span>Run AI Risk Assessment</span>
              <ArrowRight className="size-5 shrink-0" />
            </Link>
            <Link href="/how-it-works" className={buttonVariants({ variant: 'outline', size: 'xl', className: 'text-base sm:text-lg' })}>
              <span>{dict.home.heroCtaPrimary}</span>
              <ChevronRight className="size-4 shrink-0" />
            </Link>
          </div>
          <BreathControls />
        </section>

        {/* Descent into the airway */}
        <DiveStory />

        {/* 2. Mandatory Non-Diagnostic Clinical Safety Notice */}
        <section className="xp-chapter xp-check" data-chapter="check">
          <div className="xp-column">
            <h2 className="xp-display">Clinical Decision Support - Not Medical Diagnosis</h2>
            <p className="xp-lead">{dict.common.clinicalNoticeBody}</p>
            <p className="xp-note">
              <strong>Screening Reality:</strong> While Low-Dose CT (LDCT) is the reliable gold standard for lung cancer detection, it carries radiation risks and is not available in every rural or underserved hospital. Lungent bridges this preliminary gap at community level.
            </p>
            <div className="mt-8">
              <Link href="/about" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                <ShieldCheck className="size-5" />
                <span>Clinical Scope</span>
                <ChevronRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 3. Why Early Detection & Risk Awareness Matter */}
        <section className="xp-chapter xp-stats" data-chapter="stats">
          <header>
            <h2 className="xp-display">{dict.home.whyEarlyDetectionTitle}</h2>
            <p className="xp-lead">{dict.home.whyEarlyDetectionSubtitle}</p>
          </header>
          <ul className="xp-stat-list">
            {stats.map((stat) => (
              <li key={stat.value} className="xp-stat">
                <b>{stat.value}</b>
                <p>{stat.label}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 4. Model Performance, read on the lightbox */}
        <section className="xp-evidence" data-chapter="evidence" data-cover>
          <ModelPerformanceSection />
        </section>

        {/* 5. Ecosystem Architecture (roadmap) */}
        <section className="xp-care" data-chapter="care">
          <header>
            <div className="xp-roadmap">
              <Sparkles className="size-3.5" />
              <span>Upcoming Mega Update · Phase 2 &amp; Phase 3 Roadmap</span>
            </div>
            <h2 className="xp-display">Ecosystem Architecture &amp; Unified Workspaces</h2>
            <p className="xp-lead">
              Future-proof multi-disciplinary care pathways currently in active roadmap development. <strong>Phase 3 Roadmap:</strong> Integrating future EHR and Imaging models to further <strong>minimize false positives</strong> and refine diagnostic accuracy.
            </p>
          </header>
          <ul className="xp-films">
            {workspaceCards.map((card) => {
              const Icon = card.icon
              return (
                <li key={card.href}>
                  <article className="xp-film">
                    <div className="xp-film-meta">
                      <span>Roadmap Pilot</span>
                      <span>Target: Q2 2026</span>
                    </div>
                    <div className="xp-film-icon">
                      <span>
                        <Icon className="size-6" />
                      </span>
                      <span className="xp-soon">Coming Soon</span>
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.desc}</p>
                    <Link href={card.href}>
                      <span>Preview Demo</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </article>
                </li>
              )
            })}
          </ul>
        </section>

        {/* Exhale: back to the whole lungs */}
        <section className="xp-finale" data-chapter="finale">
          <h2>Take a breath. Then take the check.</h2>
          <BreathHold href="/ai-assessment" />
          <Link href="/ai-assessment">Or go straight to the assessment</Link>
        </section>
      </main>

      <Footer />
      <InteractiveUserGuide />
    </div>
  )
}
