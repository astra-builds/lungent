import type { Metadata } from 'next'
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/newsreader/standard.css'
import '@fontsource-variable/newsreader/standard-italic.css'
import '@fontsource/hind-siliguri/bengali-400.css'
import '@fontsource/hind-siliguri/bengali-600.css'
import { LanguageProvider } from '@/i18n'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { OfflineConnectivityBanner } from '@/components/shared/offline-connectivity-banner'
import { AmbientStage } from '@/experience/ambient'
import './globals.css'

export const metadata: Metadata = {
  title: 'Lungent - Intelligent Lung Health Assessment',
  description:
    'A web-based lung cancer risk assessment, screening eligibility evaluation, symptom-based clinical triage, and clinical decision-support platform.',
  icons: {
    icon: '/favicon.svg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className="font-sans antialiased"
      suppressHydrationWarning
    >
      <body className="min-h-screen text-foreground flex flex-col transition-colors duration-200">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
          storageKey="lungent_theme"
        >
          <AmbientStage />
          <LanguageProvider>
            <OfflineConnectivityBanner />
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
