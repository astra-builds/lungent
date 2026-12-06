// Landmark studies, curated by hand. Every citation was checked against PubMed
// and Europe PMC, and the plain-language lines are summaries, not quotations.
export interface Landmark {
  year: number
  title: string
  by: string
  doi: string
  plain: string
  plainBn: string
}

export const LANDMARKS: Landmark[] = [
  { year: 1950, title: 'Smoking and carcinoma of the lung', by: 'Doll and Hill, British Medical Journal', doi: '10.1136/bmj.2.4682.739',
    plain: 'A careful early study that tied cigarette smoking to lung cancer.',
    plainBn: 'একটি যত্নশীল প্রাথমিক গবেষণা, যা সিগারেট ধূমপানকে ফুসফুসের ক্যান্সারের সঙ্গে যুক্ত করেছিল।' },
  { year: 2002, title: 'Lung cancer, cardiopulmonary mortality, and long-term exposure to fine particulate air pollution', by: 'Pope and colleagues, JAMA', doi: '10.1001/jama.287.9.1132',
    plain: 'Every extra 10 µg/m³ of long-term fine particle pollution went with about 8% more lung cancer deaths.',
    plainBn: 'দীর্ঘ সময় ধরে প্রতি ১০ µg/m³ বেশি সূক্ষ্ম ধুলিকণা দূষণের সঙ্গে ফুসফুসের ক্যান্সারে মৃত্যু প্রায় ৮% বেশি ছিল।' },
  { year: 2011, title: 'Reduced lung-cancer mortality with low-dose computed tomographic screening', by: 'National Lung Screening Trial team, New England Journal of Medicine', doi: '10.1056/NEJMoa1102873',
    plain: 'Yearly low-dose CT cut lung cancer deaths by about 20% in high-risk smokers, compared with chest X-ray.',
    plainBn: 'উচ্চ ঝুঁকির ধূমপায়ীদের মধ্যে প্রতি বছর লো-ডোজ সিটি স্ক্যান বুকের এক্স-রের তুলনায় ফুসফুসের ক্যান্সারে মৃত্যু প্রায় ২০% কমিয়েছে।' },
  { year: 2018, title: 'Osimertinib in untreated EGFR-mutated advanced non-small-cell lung cancer', by: 'Soria and colleagues, New England Journal of Medicine', doi: '10.1056/NEJMoa1713137',
    plain: 'A targeted drug held the disease back for a median of 18.9 months, against 10.2 with earlier ones.',
    plainBn: 'একটি লক্ষ্যভিত্তিক ওষুধ রোগের অগ্রগতি গড়ে ১৮.৯ মাস ঠেকিয়ে রেখেছে, আগের ওষুধে যা ছিল ১০.২ মাস।' },
  { year: 2020, title: 'Reduced lung-cancer mortality with volume CT screening in a randomized trial', by: 'de Koning and colleagues, New England Journal of Medicine', doi: '10.1056/NEJMoa1911793',
    plain: 'A second large trial agreed: about 24% fewer lung cancer deaths among high-risk men over ten years.',
    plainBn: 'দ্বিতীয় একটি বড় গবেষণাও একমত: দশ বছরে উচ্চ ঝুঁকির পুরুষদের মধ্যে ফুসফুসের ক্যান্সারে মৃত্যু প্রায় ২৪% কম।' },
  { year: 2021, title: 'Screening for lung cancer: US Preventive Services Task Force recommendation statement', by: 'US Preventive Services Task Force, JAMA', doi: '10.1001/jama.2021.1117',
    plain: 'US guidance widened yearly screening to ages 50 to 80 with a 20 pack-year smoking history.',
    plainBn: 'যুক্তরাষ্ট্রের নির্দেশনা বার্ষিক স্ক্রিনিং ৫০ থেকে ৮০ বছর বয়সে এবং ২০ প্যাক-বছরের ধূমপানের ইতিহাসে বিস্তৃত করেছে।' },
  { year: 2023, title: 'Lung adenocarcinoma promotion by air pollutants', by: 'Hill and colleagues, Nature', doi: '10.1038/s41586-023-05874-3',
    plain: 'Showed how polluted air can wake dormant mutated cells, helping explain cancer in people who never smoked.',
    plainBn: 'দেখিয়েছে দূষিত বাতাস কীভাবে সুপ্ত পরিব্যক্ত কোষকে জাগিয়ে তুলতে পারে, যা ধূমপান না করা মানুষের ক্যান্সার বুঝতে সাহায্য করে।' },
]
