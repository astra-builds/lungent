import { PhoneCall } from 'lucide-react'
import { COPY, EMERGENCY_NUMBER } from '../messages'
import type { Lang, RedFlag } from '../types'

export function UrgentNotice({ flags, lang, followed }: { flags: RedFlag[]; lang: Lang; followed: boolean }) {
  const copy = COPY[lang]
  return (
    <div role="alert" className="space-y-3 rounded-2xl border-2 border-destructive bg-destructive-subtle p-4 sm:p-5">
      <p className="text-base font-bold text-destructive">{copy.urgentTitle}</p>
      {flags.length ? (
        flags.map((flag) => <p key={flag} className="leading-7 text-foreground">{copy.urgentBody[flag]}</p>)
      ) : (
        <p className="leading-7 text-foreground">{copy.urgentAssessed}</p>
      )}
      <a
        href={`tel:${EMERGENCY_NUMBER}`}
        className="xp-cta inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <PhoneCall className="size-4" aria-hidden="true" />
        {copy.urgentCall}
      </a>
      {followed && <p className="text-sm text-muted-foreground">{copy.urgentStill}</p>}
    </div>
  )
}
