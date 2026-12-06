import React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export interface LogoProps {
  className?: string
  variant?: 'full' | 'compact' | 'mark-only'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  showTagline?: boolean
  href?: string
}

export function Logo({
  className,
  variant = 'compact',
  size = 'md',
  showTagline = false,
  href = '/',
}: LogoProps) {
  const sizeMap = {
    sm: { icon: 20, text: 'text-base', tagline: 'text-[10px]' },
    md: { icon: 28, text: 'text-xl', tagline: 'text-xs' },
    lg: { icon: 36, text: 'text-2xl', tagline: 'text-sm' },
    xl: { icon: 48, text: 'text-3xl', tagline: 'text-base' },
  }

  const currentSize = sizeMap[size]

  const Mark = (
    <svg
      width={currentSize.icon}
      height={currentSize.icon}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 text-[#ff4a55] transition-transform duration-500 group-hover:scale-110"
      aria-hidden="true"
    >
      {/* Windpipe, the two main bronchi and the first branchings */}
      <path
        d="M16 3v12m0 0c-6 0-10 5-10 11m10-11c6 0 10 5 10 11M10.5 17.5l.8 9M21.5 17.5l-.8 9M12 9.5 16 13l4-3.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )

  const content = (
    <div className={cn('group inline-flex items-center gap-2.5 select-none', className)}>
      {Mark}
      {variant !== 'mark-only' && (
        <div className="flex flex-col leading-tight">
          <div className="flex items-baseline gap-1.5">
            <span className={cn('font-extrabold tracking-[-0.03em] text-foreground font-sans', currentSize.text)}>
              Lungent
            </span>
            {variant === 'full' && (
              <span className="hidden sm:inline-block text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                Clinical
              </span>
            )}
          </div>
          {(showTagline || variant === 'full') && (
            <span className={cn('text-muted-foreground font-medium hidden sm:block', currentSize.tagline)}>
              Understand risk. Reveal insights. Guide decisions.
            </span>
          )}
        </div>
      )}
    </div>
  )

  if (href) {
    return (
      <Link
        href={href}
        className="inline-flex items-center focus-visible:ring-2 focus-visible:ring-ring rounded-xl p-1 transition-all duration-200 hover:opacity-85 hover:scale-[1.02] cursor-pointer"
        aria-label="Lungent - Home"
      >
        {content}
      </Link>
    )
  }

  return content
}
