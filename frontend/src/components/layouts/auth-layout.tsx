'use client'

import * as React from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { Logo } from "@/components/shared/logo"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { ArrowLeft, ShieldCheck } from "lucide-react"
import { cn } from "@/lib/utils"

export interface AuthLayoutProps {
  title: string
  subtitle?: string
  badge?: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

export function AuthLayout({
  title,
  subtitle,
  badge,
  children,
  footer,
  className,
}: AuthLayoutProps) {
  return (
    <div className="relative min-h-screen flex flex-col justify-between xp-shell selection:bg-primary/20 overflow-x-hidden">
      {/* Top Navbar */}
      <header className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <Logo size="md" variant="full" href="/" />
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors py-2 px-4 rounded-full hover:bg-primary/10"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* On wide screens the lungs breathe on the left and the form sits to the right. */}
      <main className="flex-1 flex items-center justify-center min-[1180px]:justify-end p-4 sm:p-6 lg:p-8 min-[1180px]:pr-[8vw] max-[1179px]:items-end max-[1179px]:pt-[22svh] z-10">
        <motion.div
          initial={{ opacity: 0, y: 34, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "w-full max-w-md rounded-[2rem] border border-border bg-card p-7 sm:p-10 shadow-[0_40px_90px_-40px_rgb(4_6_30/0.65)] backdrop-blur-xl space-y-6",
            className
          )}
        >
          {badge && (
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary/12 text-primary border border-primary/25">
                <ShieldCheck className="size-3.5" />
                <span>{badge}</span>
              </span>
            </div>
          )}

          <div className="text-center space-y-2">
            <h1 className="text-4xl font-extrabold [font-stretch:85%] text-foreground font-sans">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
                {subtitle}
              </p>
            )}
          </div>

          <div>{children}</div>

          {footer && (
            <div className="pt-4 border-t border-border text-center text-sm text-muted-foreground">
              {footer}
            </div>
          )}
        </motion.div>
      </main>

      {/* Footer Disclaimer */}
      <footer className="text-center text-xs text-muted-foreground py-4 px-4 z-10">
        <p>© 2026 Lungent. Evidence-Based Pulmonary Decision Support.</p>
      </footer>
    </div>
  )
}
