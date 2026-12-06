// Fixed rules for symptoms that must be sent to a person. They run before any
// network call, in the browser and on the server, and deliberately over-trigger:
// a needless warning costs little, a missed one does not.
import { normalise } from './language'
import type { RedFlag } from './types'

const gap = (words: number) => `(?:\\W+\\w+){0,${words}}?\\W+`
const en = (source: string) => new RegExp(`\\b(?:${source})\\b`)
/** Bangla has no reliable \b, so these are plain patterns over normalised text. */
const bn = (source: string) => new RegExp(source.normalize('NFC'))
/** Up to a few words between two Bangla fragments, within one sentence. */
const near = '[^।?!.,]{0,24}?'

const RULES: Record<RedFlag, RegExp[]> = {
  blood: [
    en(`(?:cough(?:s|ed|ing)?|spit(?:s|ting)?|spat)${gap(3)}blood(?:y)?`),
    en(`blood(?:y)?${gap(4)}(?:cough(?:s|ed|ing)?|sputum|phlegm|spit|mucus)`),
    en(`(?:cough(?:ing)?|sputum|phlegm|spit|mucus)${gap(3)}(?:blood|bloody|blood-?stained|blood-?streaked)`),
    en('h(?:a)?emoptysis'),
    bn(`(?:কাশি|কাশলে|কাশছি|কফ|থুতু|থুথু|শ্লেষ্মা)${near}রক্ত`),
    bn(`রক্ত${near}(?:কাশি|কাশলে|কাশছি|কফ|থুতু|থুথু)`),
    en(`(?:kash\\w*|kof|kaf|thutu)${gap(3)}(?:rokto|rakta)`),
    en(`(?:rokto|rakta)${gap(2)}(?:kash\\w*|kof|kaf)`),
  ],
  breathing: [
    en("(?:can(?:'t|not| not|t)|could(?:n't| not|nt)|unable to|struggl(?:e|es|ing) to|fighting to)(?: \\w+)? (?:breath(?:e|ing)?)"),
    en(`(?:severe(?:ly)?|extreme(?:ly)?|sudden(?:ly)?|terrible|very bad)${gap(2)}(?:breathless(?:ness)?|short(?:ness)? of breath|(?:difficulty|trouble) (?:in )?breathing|breathing (?:difficulty|trouble|problems?))`),
    en(`(?:breathless(?:ness)?|short(?:ness)? of breath|(?:difficulty|trouble) breathing)${gap(3)}(?:severe|suddenly|very bad|at rest)`),
    en('(?:very|really|extremely) (?:hard|difficult) to breathe'),
    en('gasping(?: for (?:air|breath))?'),
    en('chok(?:ing|ed)'),
    en(`(?:lips?|face|fingertips?)${gap(3)}(?:blue|bluish|grey|gray)`),
    bn(`(?:শ্বাস|নিঃশ্বাস|নিশ্বাস|দম)${near}(?:নিতে|নেওয়া|ফেলতে)?${near}(?:পারছি না|পারছিনা|পারছে না|পারছেনা|পারি না|পাচ্ছি না|পাচ্ছে না)`),
    bn(`(?:তীব্র|প্রচণ্ড|প্রচন্ড|ভীষণ|খুব|মারাত্মক|হঠাৎ)${near}(?:শ্বাসকষ্ট|শ্বাস কষ্ট|শ্বাস নিতে কষ্ট)`),
    bn(`(?:শ্বাসকষ্ট|শ্বাস নিতে)${near}(?:তীব্র|প্রচণ্ড|প্রচন্ড|ভীষণ|খুব কষ্ট|মারাত্মক)`),
    bn('দম বন্ধ'),
    bn(`ঠোঁট${near}নীল`),
    en(`(?:shash|sas|dom|nishash)${gap(3)}(?:nite|nitey)?${gap(1)}(?:parchi ?na|parche ?na|pari ?na)`),
    en('(?:khub|onek|prochondo) (?:shash|sas) ?kos?h?to|dom bondho'),
  ],
  chest: [
    en(`chest${gap(1)}(?:pain(?:s|ful)?|hurt(?:s|ing)?|tight(?:ness)?|pressure|crushing)`),
    en(`(?:pain(?:s)?|tightness|pressure|crushing)${gap(1)}(?:in|on|across)(?: \\w+)? chest`),
    bn(`(?:বুকে|বুকের|বুক|বুকটা)${near}(?:ব্যথা|ব্যাথা|বেদনা|চাপ)`),
    en(`(?:buke|buker|buk)${gap(2)}(?:betha|batha|byatha|bytha|chap)`),
  ],
}

export function detectRedFlags(question: string): RedFlag[] {
  const text = normalise(question)
  return (Object.keys(RULES) as RedFlag[]).filter((flag) => RULES[flag].some((rule) => rule.test(text)))
}
