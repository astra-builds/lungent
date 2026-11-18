'use client'

import React, { useState } from 'react'
import { HelpCircle, CheckCircle2, ArrowRight, ShieldCheck, Stethoscope, Sparkles } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { buttonVariants } from '@/components/ui/button'

export function InteractiveUserGuide() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Floating Help Button */}
      <div className="fixed bottom-6 right-6 z-40 print:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2.5 px-4 py-3 rounded-full bg-teal-800 text-white dark:bg-teal-700 hover:bg-teal-900 dark:hover:bg-teal-600 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 active:scale-95"
          aria-label="How to use Lungent guide"
        >
          <HelpCircle className="size-5 shrink-0 transition-transform group-hover:rotate-12" aria-hidden="true" />
          <span className="text-sm font-semibold tracking-wide">How it works</span>
        </button>
      </div>

      {/* Guide Modal Dialog */}
      <Dialog
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title="How to use Lungent"
        description="A simple 3-step guide to assess your pulmonary health risk"
        size="lg"
        footer={
          <div className="flex w-full justify-end">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className={buttonVariants({
                variant: 'default',
                size: 'default',
                className: 'px-6 font-semibold bg-teal-800 hover:bg-teal-900 text-white cursor-pointer',
              })}
            >
              Got it
            </button>
          </div>
        }
      >
        <div className="space-y-4 py-2">
          {/* Step 1 */}
          <div className="flex items-start gap-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
            <div className="size-9 rounded-xl bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-200 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
              1
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">Answer basic health questions</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                Click <strong>"Run AI Assessment"</strong> and answer basic questions about your age, smoking history, and symptoms. No expensive tests or scans needed.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex items-start gap-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
            <div className="size-9 rounded-xl bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-200 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
              2
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">Instant intelligent analysis</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                Our AI instantly analyzes your data against clinical guidelines and environmental factors to calculate your personalized risk level.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start gap-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
            <div className="size-9 rounded-xl bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-200 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
              3
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-foreground">Get a clear recommendation</h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                You will get a clear, easy-to-understand recommendation (<strong>Rule-Out</strong>, <strong>Review</strong>, or <strong>Refer</strong>) along with key factors that you can download or share with your doctor.
              </p>
            </div>
          </div>

          {/* Clinical reassurance footnote */}
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-teal-50/50 dark:bg-teal-950/20 text-xs text-teal-900 dark:text-teal-200">
            <ShieldCheck className="size-4 shrink-0 text-teal-700 dark:text-teal-400" />
            <span>Private, confidential, and designed to support you and your healthcare provider.</span>
          </div>
        </div>
      </Dialog>
    </>
  )
}

