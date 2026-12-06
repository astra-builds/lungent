import type { Metadata } from 'next'
import { Header } from '@/components/layouts/header'
import { Footer } from '@/components/layouts/footer'
import { SectionContainer } from '@/components/layouts/section-container'
import { AssistantChat } from '@/modules/assistant/components/assistant-chat'
import '@/modules/assistant/components/assistant.css'

export const metadata: Metadata = {
  title: 'Lung Health Assistant - Lungent',
  description: 'Ask about lung health in English or Bangla and get answers with sources you can open.',
}

export default function AssistantPage() {
  return (
    <div className="xp-shell relative flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-4 sm:py-5 lg:py-6">
        <SectionContainer size="lg">
          <AssistantChat />
        </SectionContainer>
      </main>
      <Footer />
    </div>
  )
}
