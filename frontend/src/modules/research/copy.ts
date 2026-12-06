// Interface wording in both languages. Paper titles and abstracts stay in the
// language they were published in.
import type { Kind, Sort, TopicId } from './types'

export type Lang = 'en' | 'bn'

export interface Copy {
  title: string
  lead: string
  guidesTab: string
  researchTab: string
  tabsLabel: string
  languageLabel: string
  landmarksTitle: string
  landmarksLead: string
  landmarksLabel: string
  readPaper: string
  scrollBack: string
  scrollForward: string
  searchTitle: string
  searchLabel: string
  searchPlaceholder: string
  search: string
  clear: string
  topicsLabel: string
  topics: Record<TopicId, string>
  kindLabel: string
  kinds: Record<Kind, string>
  free: string
  fromYear: string
  toYear: string
  anyYear: string
  sortLabel: string
  sorts: Record<Sort, string>
  loading: string
  resultsFound: (total: number, from: number, to: number) => string
  latestNote: string
  noResultsTitle: string
  noResultsBody: string
  resetFilters: string
  errorTitle: string
  errorBody: string
  offlineTitle: string
  offlineBody: string
  limitTitle: string
  limitBody: (seconds: number) => string
  signedOutTitle: string
  signedOutBody: string
  retry: string
  openPubmed: string
  freeBadge: string
  citedBy: (n: number) => string
  showAbstract: string
  hideAbstract: string
  details: string
  abstractLoading: string
  abstractMissing: string
  abstractError: string
  keywords: string
  openFull: string
  openDoi: string
  copyCitation: string
  copied: string
  close: string
  previous: string
  next: string
  pageOf: (page: number, pages: number) => string
  source: string
  notAdvice: string
}

const bnDigits = (n: number) => n.toLocaleString('bn-BD')
const enDigits = (n: number) => n.toLocaleString('en-US')

export const COPY: Record<Lang, Copy> = {
  en: {
    title: 'Lung research, in one place',
    lead: 'Search the published medical literature on the lungs, from landmark trials to this year’s papers.',
    guidesTab: 'Health guides',
    researchTab: 'Research literature',
    tabsLabel: 'Library sections',
    languageLabel: 'Interface language',
    landmarksTitle: 'Studies that changed lung care',
    landmarksLead: 'Seven papers worth knowing, in plain words.',
    landmarksLabel: 'Landmark lung studies, oldest first',
    readPaper: 'Read the paper',
    scrollBack: 'Earlier studies',
    scrollForward: 'Later studies',
    searchTitle: 'Search the literature',
    searchLabel: 'Search lung research',
    searchPlaceholder: 'Radon, COPD, pulmonary fibrosis…',
    search: 'Search',
    clear: 'Clear',
    topicsLabel: 'Browse by topic',
    topics: {
      'lung-cancer': 'Lung cancer', copd: 'COPD', asthma: 'Asthma', tuberculosis: 'Tuberculosis', pneumonia: 'Pneumonia',
      fibrosis: 'Pulmonary fibrosis', 'air-pollution': 'Air pollution', smoking: 'Smoking and quitting', screening: 'Screening', bangladesh: 'Bangladesh',
    },
    kindLabel: 'Type of paper',
    kinds: { all: 'Everything', review: 'Reviews', trial: 'Clinical trials' },
    free: 'Free to read',
    fromYear: 'From',
    toYear: 'To',
    anyYear: 'Any year',
    sortLabel: 'Sort by',
    sorts: { relevance: 'Best match', date: 'Newest' },
    loading: 'Searching the literature…',
    resultsFound: (total, from, to) => `${enDigits(total)} papers found. Showing ${enDigits(from)} to ${enDigits(to)}.`,
    latestNote: 'Showing the newest lung papers. Search or pick a topic to narrow them down.',
    noResultsTitle: 'No papers match',
    noResultsBody: 'Try fewer words, a broader topic, or remove a filter. Searches work in English.',
    resetFilters: 'Reset filters',
    errorTitle: 'The literature service is not answering',
    errorBody: 'This is usually temporary. The landmark studies above still work. Try again in a moment.',
    offlineTitle: 'You appear to be offline',
    offlineBody: 'Reconnect and search again. The landmark studies above are still here.',
    limitTitle: 'Too many searches',
    limitBody: (s) => `Please wait about ${s} seconds, then try again.`,
    signedOutTitle: 'Sign in to search',
    signedOutBody: 'Your session has ended. Sign in again to continue.',
    retry: 'Try again',
    openPubmed: 'Search on PubMed',
    freeBadge: 'Free to read',
    citedBy: (n) => `Cited by ${enDigits(n)} free articles`,
    showAbstract: 'Show abstract',
    hideAbstract: 'Hide abstract',
    details: 'Details',
    abstractLoading: 'Loading the abstract…',
    abstractMissing: 'This record has no abstract. Open the paper to read it.',
    abstractError: 'The abstract could not be loaded. Open the paper to read it.',
    keywords: 'Keywords',
    openFull: 'Read free full text',
    openDoi: 'Open on the publisher’s site',
    copyCitation: 'Copy citation',
    copied: 'Citation copied',
    close: 'Close',
    previous: 'Previous',
    next: 'Next',
    pageOf: (page, pages) => `Page ${enDigits(page)} of ${enDigits(pages)}`,
    source: 'Records and abstracts come live from PubMed, a service of the US National Library of Medicine. Full text is only free where the publisher allows it.',
    notAdvice: 'Research papers are for learning. They are not medical advice for your own care.',
  },
  bn: {
    title: 'ফুসফুসের গবেষণা, এক জায়গায়',
    lead: 'ফুসফুস নিয়ে প্রকাশিত চিকিৎসা গবেষণা খুঁজুন, যুগান্তকারী পরীক্ষা থেকে এ বছরের প্রবন্ধ পর্যন্ত।',
    guidesTab: 'স্বাস্থ্য নির্দেশিকা',
    researchTab: 'গবেষণা প্রবন্ধ',
    tabsLabel: 'লাইব্রেরির বিভাগ',
    languageLabel: 'ইন্টারফেসের ভাষা',
    landmarksTitle: 'যে গবেষণা ফুসফুসের চিকিৎসা বদলেছে',
    landmarksLead: 'জেনে রাখার মতো সাতটি প্রবন্ধ, সহজ ভাষায়।',
    landmarksLabel: 'ফুসফুস নিয়ে যুগান্তকারী গবেষণা, পুরোনো থেকে নতুন',
    readPaper: 'প্রবন্ধটি পড়ুন',
    scrollBack: 'আগের গবেষণা',
    scrollForward: 'পরের গবেষণা',
    searchTitle: 'গবেষণা খুঁজুন',
    searchLabel: 'ফুসফুসের গবেষণা খুঁজুন',
    searchPlaceholder: 'radon, COPD, pulmonary fibrosis…',
    search: 'খুঁজুন',
    clear: 'মুছুন',
    topicsLabel: 'বিষয় অনুযায়ী দেখুন',
    topics: {
      'lung-cancer': 'ফুসফুসের ক্যান্সার', copd: 'সিওপিডি', asthma: 'হাঁপানি', tuberculosis: 'যক্ষ্মা', pneumonia: 'নিউমোনিয়া',
      fibrosis: 'ফুসফুসের ফাইব্রোসিস', 'air-pollution': 'বায়ুদূষণ', smoking: 'ধূমপান ও ছাড়া', screening: 'স্ক্রিনিং', bangladesh: 'বাংলাদেশ',
    },
    kindLabel: 'প্রবন্ধের ধরন',
    kinds: { all: 'সব', review: 'পর্যালোচনা', trial: 'ক্লিনিক্যাল ট্রায়াল' },
    free: 'বিনা মূল্যে পড়া যায়',
    fromYear: 'থেকে',
    toYear: 'পর্যন্ত',
    anyYear: 'যেকোনো বছর',
    sortLabel: 'সাজান',
    sorts: { relevance: 'সবচেয়ে মিল', date: 'সবচেয়ে নতুন' },
    loading: 'প্রবন্ধ খোঁজা হচ্ছে…',
    resultsFound: (total, from, to) => `${bnDigits(total)}টি প্রবন্ধ পাওয়া গেছে। ${bnDigits(from)} থেকে ${bnDigits(to)} দেখানো হচ্ছে।`,
    latestNote: 'ফুসফুস নিয়ে সবচেয়ে নতুন প্রবন্ধ দেখানো হচ্ছে। সংকীর্ণ করতে খুঁজুন বা বিষয় বেছে নিন।',
    noResultsTitle: 'কোনো প্রবন্ধ মেলেনি',
    noResultsBody: 'কম শব্দ, বিস্তৃত বিষয় দিন বা কোনো ফিল্টার সরান। খোঁজা ইংরেজিতে কাজ করে।',
    resetFilters: 'ফিল্টার রিসেট',
    errorTitle: 'গবেষণা সেবা সাড়া দিচ্ছে না',
    errorBody: 'এটি সাধারণত সাময়িক। উপরের যুগান্তকারী গবেষণাগুলো এখনও দেখা যাবে। একটু পরে আবার চেষ্টা করুন।',
    offlineTitle: 'আপনি অফলাইনে আছেন মনে হচ্ছে',
    offlineBody: 'আবার সংযুক্ত হয়ে খুঁজুন। উপরের যুগান্তকারী গবেষণাগুলো এখানেই আছে।',
    limitTitle: 'অনেকবার খোঁজা হয়েছে',
    limitBody: (s) => `প্রায় ${bnDigits(s)} সেকেন্ড অপেক্ষা করে আবার চেষ্টা করুন।`,
    signedOutTitle: 'খুঁজতে সাইন ইন করুন',
    signedOutBody: 'আপনার সেশন শেষ হয়েছে। চালিয়ে যেতে আবার সাইন ইন করুন।',
    retry: 'আবার চেষ্টা করুন',
    openPubmed: 'পাবমেডে খুঁজুন',
    freeBadge: 'বিনা মূল্যে পড়া যায়',
    citedBy: (n) => `${bnDigits(n)}টি উন্মুক্ত প্রবন্ধে উল্লেখিত`,
    showAbstract: 'সারসংক্ষেপ দেখুন',
    hideAbstract: 'সারসংক্ষেপ লুকান',
    details: 'বিস্তারিত',
    abstractLoading: 'সারসংক্ষেপ আসছে…',
    abstractMissing: 'এই রেকর্ডে সারসংক্ষেপ নেই। পড়তে প্রবন্ধটি খুলুন।',
    abstractError: 'সারসংক্ষেপ আনা যায়নি। পড়তে প্রবন্ধটি খুলুন।',
    keywords: 'মূল শব্দ',
    openFull: 'বিনামূল্যের পূর্ণ লেখা পড়ুন',
    openDoi: 'প্রকাশকের সাইটে খুলুন',
    copyCitation: 'উদ্ধৃতি কপি করুন',
    copied: 'উদ্ধৃতি কপি হয়েছে',
    close: 'বন্ধ করুন',
    previous: 'আগের',
    next: 'পরের',
    pageOf: (page, pages) => `${bnDigits(pages)} পৃষ্ঠার মধ্যে ${bnDigits(page)}`,
    source: 'রেকর্ড ও সারসংক্ষেপ সরাসরি পাবমেড থেকে আসে, যা যুক্তরাষ্ট্রের ন্যাশনাল লাইব্রেরি অব মেডিসিনের সেবা। পূর্ণ লেখা কেবল সেখানেই বিনামূল্যে, যেখানে প্রকাশক অনুমতি দেন।',
    notAdvice: 'গবেষণা প্রবন্ধ শেখার জন্য। এগুলো আপনার নিজের চিকিৎসার পরামর্শ নয়।',
  },
}
