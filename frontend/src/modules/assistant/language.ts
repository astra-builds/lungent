import type { Lang } from './types'

const BENGALI = /[\u0980-\u09FF]/

/** Canonical form for matching: composed consistently, no invisible joiners. */
export function normalise(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
    .replace(/[‘’ʼ`´]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** A question written in Bangla is answered in Bangla; otherwise the chosen language wins. */
export function answerLanguage(question: string, chosen: Lang): Lang {
  return BENGALI.test(question) ? 'bn' : chosen
}
