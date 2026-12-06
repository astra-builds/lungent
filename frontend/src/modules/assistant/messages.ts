// Every fixed sentence the assistant can say, in both languages. Safety wording
// lives here so it never depends on a model.
import type { Boundary, FailureReason, Lang, RedFlag } from './types'

export const EMERGENCY_NUMBER = '999'

interface Copy {
  title: string
  lead: string
  inputLabel: string
  placeholder: string
  send: string
  stop: string
  languageLabel: string
  disclaimer: string
  privacy: string
  samplesLabel: string
  samples: string[]
  conversation: string
  yourQuestion: string
  assistantName: string
  assistantRole: string
  orbCaption: string
  orbIdle: string
  suggestionsTitle: string
  notesSummary: string
  hidePassages: string
  urgentTitle: string
  urgentBody: Record<RedFlag, string>
  urgentAssessed: string
  urgentCall: string
  urgentStill: string
  steps: Record<'searching' | 'checking' | 'writing', string>
  sourcesTitle: string
  sourceLabel: (n: number) => string
  excerpt: string
  copied: string
  offTopic: string
  notCovered: string
  boundary: Record<Boundary, string>
  unavailable: Record<FailureReason, string>
  passagesInstead: string
  network: string
  signIn: string
  signInLink: string
  tooLong: string
  tryAgain: string
  ready: string
  clear: string
}

export const COPY: Record<Lang, Copy> = {
  en: {
    title: 'Ask what you keep putting off.',
    lead: 'Answers about lung health, written only from health guidelines and open research, with sources you can open.',
    inputLabel: 'Your question',
    placeholder: 'Ask about lungs, smoking, screening or air',
    send: 'Ask',
    stop: 'Stop',
    languageLabel: 'Language',
    disclaimer: 'This is general information, not a diagnosis or medical advice. It can be wrong. In an emergency call 999.',
    privacy: 'Your question is sent to outside AI services to be answered, and those services may keep it. Leave out names and other personal details. Lungent does not save your questions.',
    samplesLabel: 'Sample questions',
    samples: ['I quit smoking 8 years ago. Do I still need screening?', 'Can people who never smoked get lung cancer?', 'Does cooking smoke harm the lungs?', 'I coughed up blood this morning'],
    conversation: 'Conversation',
    yourQuestion: 'You asked',
    assistantName: 'Lung Health Assistant',
    assistantRole: 'Answers from guidelines and open research',
    orbCaption: 'Your question stays on this device until you press Ask. The orb shows whether the assistant is searching, reading or writing.',
    orbIdle: 'Ready for your question',
    suggestionsTitle: 'Start with a question',
    notesSummary: 'Privacy and where answers come from',
    hidePassages: 'Hide passages',
    urgentTitle: 'This needs a person, not a chat',
    urgentBody: {
      blood: 'Coughing up blood needs a doctor today. If there is more than a few streaks, or you feel faint or breathless, go to an emergency department now.',
      breathing: 'Serious difficulty breathing is an emergency. Get help now. Sit upright and do not travel alone.',
      chest: 'Chest pain can be a heart or lung emergency. If it is severe, spreading, sudden, or comes with breathlessness or sweating, get emergency care now.',
    },
    urgentAssessed: 'What you describe may need care right away. Please contact a doctor or go to an emergency department now.',
    urgentCall: 'Call 999 (Bangladesh)',
    urgentStill: 'If this is happening to you or someone near you, do that first. General information follows.',
    steps: { searching: 'Searching the sources', checking: 'Checking what the sources support', writing: 'Writing from the sources' },
    sourcesTitle: 'Sources',
    sourceLabel: (n) => `Source ${n}`,
    excerpt: 'Passages used',
    copied: 'Copied',
    offTopic: 'I can only help with lungs, breathing, smoking, air quality and related health. Try a question about one of those.',
    notCovered: 'My sources do not answer that, so I will not guess. A doctor or pharmacist can help.',
    boundary: {
      diagnosis: 'I cannot tell you what condition you have. Only a clinician who examines you can. If symptoms last more than three weeks or are getting worse, please book a visit.',
      dosing: 'I cannot advise on medicines or doses. Please ask your doctor or a pharmacist, and do not start, stop or change a medicine because of a chat.',
      prognosis: 'I cannot predict how long someone will live or how an illness will turn out. The treating doctor, who knows the full picture, is the right person to ask.',
    },
    unavailable: {
      unconfigured: 'The answering service is not set up here.',
      rate_limit: 'Too many questions at once. Please wait a minute and try again.',
      quota: 'The free answering service has used up today’s allowance. Please try again tomorrow.',
      timeout: 'The answering service took too long. Please try again.',
      error: 'The answering service is not responding. Please try again.',
    },
    passagesInstead: 'These passages from the sources may help in the meantime.',
    network: 'Could not reach Lungent. Check your connection and try again.',
    signIn: 'Please sign in again to keep asking.',
    signInLink: 'Sign in',
    tooLong: 'Please keep the question under 500 characters.',
    tryAgain: 'Try again',
    ready: 'Answer ready',
    clear: 'Clear conversation',
  },
  bn: {
    title: 'যে প্রশ্নটা এড়িয়ে যাচ্ছেন, সেটাই করুন।',
    lead: 'ফুসফুসের স্বাস্থ্য নিয়ে উত্তর, শুধু স্বাস্থ্য নির্দেশিকা ও উন্মুক্ত গবেষণা থেকে লেখা, সঙ্গে খুলে দেখার মতো সূত্র।',
    inputLabel: 'আপনার প্রশ্ন',
    placeholder: 'ফুসফুস, ধূমপান, স্ক্রিনিং বা বাতাস নিয়ে জিজ্ঞেস করুন',
    send: 'জিজ্ঞেস করুন',
    stop: 'থামান',
    languageLabel: 'ভাষা',
    disclaimer: 'এটি সাধারণ তথ্য, রোগ নির্ণয় বা চিকিৎসা পরামর্শ নয়। ভুল হতে পারে। জরুরি অবস্থায় ৯৯৯ নম্বরে কল করুন।',
    privacy: 'উত্তর দেওয়ার জন্য আপনার প্রশ্ন বাইরের এআই সেবায় পাঠানো হয়, এবং তারা তা সংরক্ষণ করতে পারে। নাম বা ব্যক্তিগত তথ্য লিখবেন না। Lungent আপনার প্রশ্ন সংরক্ষণ করে না।',
    samplesLabel: 'নমুনা প্রশ্ন',
    samples: ['ধূমপান ছাড়লে কি সত্যিই ফুসফুসের ক্যান্সারের ঝুঁকি কমে?', 'যারা কখনো ধূমপান করেনি, তাদেরও কি ফুসফুসের ক্যান্সার হতে পারে?', 'রান্নার ধোঁয়া কি ফুসফুসের ক্ষতি করে?', 'আজ সকালে কাশির সাথে রক্ত এসেছে'],
    conversation: 'কথোপকথন',
    yourQuestion: 'আপনার প্রশ্ন',
    assistantName: 'ফুসফুস স্বাস্থ্য সহায়ক',
    assistantRole: 'নির্দেশিকা ও উন্মুক্ত গবেষণা থেকে উত্তর',
    orbCaption: 'আপনি জিজ্ঞেস করার আগে প্রশ্নটি এই ডিভাইসেই থাকে। সহায়কটি খুঁজছে, পড়ছে নাকি লিখছে, তা এই গোলক দেখায়।',
    orbIdle: 'আপনার প্রশ্নের জন্য প্রস্তুত',
    suggestionsTitle: 'একটি প্রশ্ন দিয়ে শুরু করুন',
    notesSummary: 'গোপনীয়তা ও উত্তরের সূত্র',
    hidePassages: 'অংশগুলো লুকান',
    urgentTitle: 'এখানে চ্যাট নয়, একজন চিকিৎসক দরকার',
    urgentBody: {
      blood: 'কাশির সাথে রক্ত এলে আজই ডাক্তার দেখান। রক্ত বেশি হলে, মাথা ঘুরলে বা শ্বাসকষ্ট হলে এখনই জরুরি বিভাগে যান।',
      breathing: 'শ্বাস নিতে গুরুতর কষ্ট একটি জরুরি অবস্থা। এখনই সাহায্য নিন। সোজা হয়ে বসুন এবং একা যাবেন না।',
      chest: 'বুকে ব্যথা হৃদযন্ত্র বা ফুসফুসের জরুরি সমস্যা হতে পারে। ব্যথা তীব্র, হঠাৎ, ছড়িয়ে পড়া, বা শ্বাসকষ্ট ও ঘামের সাথে হলে এখনই জরুরি চিকিৎসা নিন।',
    },
    urgentAssessed: 'আপনি যা বলছেন তাতে এখনই চিকিৎসা দরকার হতে পারে। দ্রুত ডাক্তারের সাথে যোগাযোগ করুন বা জরুরি বিভাগে যান।',
    urgentCall: '৯৯৯ নম্বরে কল করুন',
    urgentStill: 'এটি আপনার বা কাছের কারও সাথে এখন ঘটলে, আগে সেটাই করুন। নিচে সাধারণ তথ্য দেওয়া হলো।',
    steps: { searching: 'সূত্রে খোঁজা হচ্ছে', checking: 'সূত্র কী সমর্থন করে যাচাই হচ্ছে', writing: 'সূত্র থেকে লেখা হচ্ছে' },
    sourcesTitle: 'সূত্র',
    sourceLabel: (n) => `সূত্র ${n}`,
    excerpt: 'ব্যবহৃত অংশ (ইংরেজি)',
    copied: 'সংগ্রহের তারিখ',
    offTopic: 'আমি শুধু ফুসফুস, শ্বাস-প্রশ্বাস, ধূমপান, বায়ুর মান ও সংশ্লিষ্ট স্বাস্থ্য বিষয়ে সাহায্য করতে পারি।',
    notCovered: 'আমার সূত্রগুলোতে এর উত্তর নেই, তাই অনুমান করব না। একজন ডাক্তার বা ফার্মাসিস্ট সাহায্য করতে পারবেন।',
    boundary: {
      diagnosis: 'আপনার কী রোগ হয়েছে তা আমি বলতে পারি না। সরাসরি পরীক্ষা করে কেবল একজন চিকিৎসকই তা বলতে পারেন। উপসর্গ তিন সপ্তাহের বেশি থাকলে বা বাড়লে ডাক্তার দেখান।',
      dosing: 'ওষুধ বা মাত্রা নিয়ে আমি পরামর্শ দিতে পারি না। আপনার ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞেস করুন, এবং চ্যাটের কথায় কোনো ওষুধ শুরু, বন্ধ বা পরিবর্তন করবেন না।',
      prognosis: 'কেউ কতদিন বাঁচবেন বা রোগের পরিণতি কী হবে তা আমি বলতে পারি না। যে চিকিৎসক পুরো অবস্থা জানেন, তাঁকেই জিজ্ঞেস করুন।',
    },
    unavailable: {
      unconfigured: 'এখানে উত্তর দেওয়ার সেবাটি চালু করা নেই।',
      rate_limit: 'একসাথে অনেক প্রশ্ন এসেছে। এক মিনিট পর আবার চেষ্টা করুন।',
      quota: 'বিনামূল্যের সেবার আজকের সীমা শেষ। আগামীকাল আবার চেষ্টা করুন।',
      timeout: 'উত্তর আসতে বেশি সময় লাগছে। আবার চেষ্টা করুন।',
      error: 'উত্তর দেওয়ার সেবা সাড়া দিচ্ছে না। আবার চেষ্টা করুন।',
    },
    passagesInstead: 'ততক্ষণ সূত্রের এই অংশগুলো কাজে লাগতে পারে।',
    network: 'Lungent-এ পৌঁছানো যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।',
    signIn: 'প্রশ্ন করতে আবার সাইন ইন করুন।',
    signInLink: 'সাইন ইন',
    tooLong: 'প্রশ্ন ৫০০ অক্ষরের মধ্যে রাখুন।',
    tryAgain: 'আবার চেষ্টা করুন',
    ready: 'উত্তর প্রস্তুত',
    clear: 'কথোপকথন মুছুন',
  },
}
