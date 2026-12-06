import type { Metadata } from 'next'
import { Header } from '@/components/layouts/header'
import { Footer } from '@/components/layouts/footer'
import { SectionContainer } from '@/components/layouts/section-container'
import { ResearchLibrary } from '@/modules/research/components/research-library'
import '@/modules/research/components/research.css'

export const metadata: Metadata = {
  title: 'Pulmonary Research Library - Lungent',
  description: 'Search published medical research on the lungs, with landmark studies explained in plain words.',
}

export default function ResearchPage() {
  return (
    <div className="xp-shell relative flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-6 sm:py-10">
        <SectionContainer size="lg">
          <ResearchLibrary />
        </SectionContainer>
      </main>
      <Footer />
    </div>
  )
}
