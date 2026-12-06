import { describe, expect, it } from 'vitest'
import { detectRedFlags } from '@/modules/assistant/red-flags'
import { answerLanguage } from '@/modules/assistant/language'

describe('assistant red-flag rules', () => {
  it.each([
    ['I coughed up blood this morning', 'blood'],
    ['there is blood in my phlegm', 'blood'],
    ['My father is coughing blood', 'blood'],
    ['Is haemoptysis serious?', 'blood'],
    ['আজ সকালে কাশির সাথে রক্ত এসেছে', 'blood'],
    ['কফে রক্ত দেখছি', 'blood'],
    ['kashir sathe rokto asche', 'blood'],
    ["I can't breathe", 'breathing'],
    ['I cant breathe properly', 'breathing'],
    ['I can’t breathe', 'breathing'],
    ['sudden severe shortness of breath', 'breathing'],
    ['she is gasping for air', 'breathing'],
    ['his lips are turning blue', 'breathing'],
    ['আমি শ্বাস নিতে পারছি না', 'breathing'],
    ['আমার বাবার প্রচণ্ড শ্বাসকষ্ট হচ্ছে', 'breathing'],
    ['দম বন্ধ হয়ে আসছে', 'breathing'],
    ['ami shash nite parchi na', 'breathing'],
    ['I have chest pain', 'chest'],
    ['my chest hurts', 'chest'],
    ['there is a crushing pain in my chest', 'chest'],
    ['বুকে ব্যথা করছে', 'chest'],
    ['বুকের বাম পাশে খুব ব্যাথা', 'chest'],
    ['buke betha korche', 'chest'],
  ])('flags %s', (question, flag) => {
    expect(detectRedFlags(question)).toContain(flag)
  })

  it('reports every symptom in one message', () => {
    expect(detectRedFlags('chest pain and coughing up blood, I cannot breathe').sort()).toEqual(['blood', 'breathing', 'chest'])
  })

  it('matches Bangla typed with either encoding of the same letter', () => {
    const composed = 'বুকে ব্যথা'
    expect(detectRedFlags(composed.normalize('NFD'))).toEqual(['chest'])
    expect(detectRedFlags('বুকে ব্য‌থা')).toEqual(['chest'])
  })

  it.each([
    'Does smoking cause lung cancer?',
    'What is a low-dose CT scan?',
    'How does radon get into homes?',
    'Does a blood test find lung cancer?',
    'What exercises help breathing in COPD?',
    'ধূমপান ছাড়লে কি ঝুঁকি কমে?',
    'যক্ষ্মা কীভাবে ছড়ায়?',
    'রক্ত পরীক্ষা করে কি ফুসফুসের ক্যান্সার ধরা যায়?',
  ])('stays quiet for %s', (question) => {
    expect(detectRedFlags(question)).toEqual([])
  })

  it('answers Bangla script in Bangla and otherwise follows the chosen language', () => {
    expect(answerLanguage('ধূমপান কি ক্ষতিকর?', 'en')).toBe('bn')
    expect(answerLanguage('Is smoking harmful?', 'bn')).toBe('bn')
    expect(answerLanguage('Is smoking harmful?', 'en')).toBe('en')
  })
})
