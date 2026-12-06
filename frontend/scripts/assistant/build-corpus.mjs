// Builds the assistant's curated corpus from sources whose terms allow reuse.
//   node scripts/assistant/build-corpus.mjs            text only, no API calls
//   node --env-file=.env.local scripts/assistant/build-corpus.mjs --embed-only
//                                                      embed the saved corpus, no refetch
//   node --env-file=.env.local scripts/assistant/build-corpus.mjs --embed
// --embed only embeds chunks whose text changed (free model, a few requests).
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net'
import { fetchSections, plainText, searchOpenReviews, splitPassages } from '../../src/lib/literature/europe-pmc.ts'

setDefaultAutoSelectFamilyAttemptTimeout(5000) // some government hosts are slow to connect

const OUT = new URL('../../src/modules/assistant/corpus/', import.meta.url)
const today = new Date().toISOString().slice(0, 10)
const AGENT = { 'User-Agent': 'corpus-builder/1.0' }

const LICENCES = {
  medlineplus: 'Public domain (US National Library of Medicine health topic summary)',
  nci: 'National Cancer Institute text, free to reuse with credit; adapted excerpts',
  nhs: 'Contains public sector information licensed under the Open Government Licence v3.0',
  uspstf: 'USPSTF recommendation, quoted with citation; no endorsement implied',
}

const MEDLINEPLUS = ['lung cancer', 'copd', 'asthma', 'tuberculosis', 'quitting smoking', 'smoking', 'secondhand smoke', 'radon', 'asbestos', 'pneumonia', 'cough', 'breathing problems', 'pulmonary rehabilitation', 'pulmonary fibrosis', 'air pollution', 'indoor air pollution', 'e-cigarettes']

const PAGES = [
  ['nci', 'National Cancer Institute', 'https://www.cancer.gov/types/lung/patient/lung-screening-pdq', 'Lung Cancer Screening', 14],
  ['nci', 'National Cancer Institute', 'https://www.cancer.gov/types/lung/patient/lung-prevention-pdq', 'Lung Cancer Prevention', 14],
  ['nhs', 'NHS', 'https://www.nhs.uk/conditions/lung-cancer/symptoms/', 'Symptoms of lung cancer', 5],
  ['nhs', 'NHS', 'https://www.nhs.uk/conditions/lung-cancer/causes/', 'Causes of lung cancer', 5],
  ['nhs', 'NHS', 'https://www.nhs.uk/conditions/coughing-up-blood/', 'Coughing up blood', 4],
  ['nhs', 'NHS', 'https://www.nhs.uk/symptoms/shortness-of-breath/', 'Shortness of breath', 5],
  ['nhs', 'NHS', 'https://www.nhs.uk/symptoms/chest-pain/', 'Chest pain', 4],
  ['nhs', 'NHS', 'https://www.nhs.uk/symptoms/cough/', 'Cough', 4],
  ['nhs', 'NHS', 'https://www.nhs.uk/conditions/tuberculosis-tb/', 'Tuberculosis (TB)', 6],
  ['nhs', 'NHS', 'https://www.nhs.uk/conditions/chronic-obstructive-pulmonary-disease-copd/', 'Chronic obstructive pulmonary disease (COPD)', 6],
  ['uspstf', 'US Preventive Services Task Force', 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/lung-cancer-screening', 'Lung Cancer: Screening (2021 recommendation)', 4],
]

const REVIEWS = [
  'TITLE:"lung cancer screening"',
  'TITLE:"lung cancer" AND TITLE:"never smokers"',
  'TITLE:"air pollution" AND TITLE:"lung cancer"',
  'TITLE:"smoking cessation" AND TITLE:lung',
  'TITLE:radon AND TITLE:"lung cancer"',
  'TITLE:"household air pollution" AND (lung OR respiratory)',
  'TITLE:"chronic obstructive pulmonary disease" AND TITLE:prevention',
  'TITLE:tuberculosis AND TITLE:"lung cancer"',
  'TITLE:"pulmonary rehabilitation"',
  'TITLE:asthma AND TITLE:"air pollution"',
  'TITLE:"early diagnosis" AND TITLE:"lung cancer"',
  'TITLE:"secondhand smoke" AND (lung OR respiratory)',
]

// Search hits that turned out to be off the subject.
const NOT_RELEVANT = /depressive symptoms|cotinine|rare interstitial|pertussis|post-covid/i

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Splits an HTML fragment into {heading, text} using its headings. */
function htmlSections(html, title) {
  const clean = html
    .replace(/<(script|style|nav|svg|form|header|footer|figure|button|aside)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
  const sections = []
  let heading = title
  let buffer = []
  const flush = () => {
    if (buffer.length) sections.push({ heading, text: buffer.join('\n') })
    buffer = []
  }
  for (const m of clean.matchAll(/<(h[1-4]|p|li)\b[^>]*>([\s\S]*?)(?=<\/\1>|<(?:h[1-4]|p|li|ul|ol)\b)/g)) {
    const text = plainText(m[2])
    if (!text) continue
    if (m[1].startsWith('h')) {
      flush()
      heading = text
    } else buffer.push(m[1] === 'li' && !/[.!?:;]$/.test(text) ? `${text};` : text)
  }
  flush()
  const skip = /related|references|about this|changes to this|permissions|syndication|clinical trials|page last reviewed|next review|more information|cookies|contents|help us|key points$|language switcher/i
  return sections.filter((s) => !skip.test(s.heading))
}

async function page(url, attempt = 1) {
  try {
    const response = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(45_000) })
    if (!response.ok) throw new Error(`${response.status} ${url}`)
    return await response.text()
  } catch (error) {
    if (attempt === 3) throw error
    await wait(3000 * attempt)
    return page(url, attempt + 1)
  }
}

const saved = process.argv.includes('--embed-only') ? JSON.parse(await readFile(new URL('corpus.json', OUT), 'utf8')) : null
const sources = saved?.sources ?? []
const chunks = saved?.chunks ?? []
function add(source, sections, limit) {
  const found = splitPassages(sections).slice(0, limit)
  if (!found.length) return console.warn('no text:', source.url)
  sources.push({ ...source, retrieved: today })
  found.forEach((p, i) => chunks.push({ id: `${source.id}-${i + 1}`, sourceId: source.id, section: p.heading, text: p.text }))
  console.log(String(found.length).padStart(3), source.publisher, '|', source.title.slice(0, 70))
}

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)

async function collect() {
  for (const topic of MEDLINEPLUS) {
    // The official web service; the summary is the public-domain part of a topic page.
    const xml = await page(`https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&retmax=10&term=${encodeURIComponent(`title:"${topic}"`)}`)
    const squash = (t) => t.toLowerCase().replace(/[^a-z]/g, '')
    const documents = [...xml.matchAll(/<document\b[^>]*url="([^"]+)"[\s\S]*?<\/document>/g)]
    const hit = documents.find((d) => squash(d[1].split('/').pop().replace('.html', '')) === squash(topic))
    if (!hit) { console.warn('no topic:', topic); continue }
    const field = (name) => {
      const raw = new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`).exec(hit[0])?.[1] ?? ''
      return raw.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    }
    const title = plainText(field('title'))
    add({ id: `mp-${slug(topic)}`, kind: 'guideline', title, publisher: 'MedlinePlus (US National Library of Medicine)', url: hit[1], licence: LICENCES.medlineplus }, htmlSections(field('FullSummary'), title), 8)
    await wait(900) // the service asks clients to stay well under 85 requests a minute
  }

  for (const [kind, publisher, url, title, limit] of PAGES) {
    const html = await page(url)
    let main = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? /<article[\s\S]*<\/article>/.exec(html)?.[0] ?? html
    if (kind === 'nci') main = main.replace(/<h2[^>]*>(?:(?!<\/h2>)[\s\S])*About (This )?PDQ[\s\S]*/i, '')
    if (kind === 'uspstf') {
      // Quoted unchanged: the recommendation summary and the clinician summary.
      const from = main.indexOf('Recommendation Summary')
      const to = main.indexOf('Supporting Evidence')
      main = main.slice(from, to > from ? to : from + 20_000).replace(/<\/?t[dh]\b[^>]*>/g, (t) => (t.startsWith('</') ? '</p>' : '<p>'))
      main = `<h2>Recommendation summary</h2>${main}`
    }
    add({ id: `${kind}-${slug(title)}`, kind: 'guideline', title, publisher, url, licence: LICENCES[kind] }, htmlSections(main, title), limit)
    await wait(1200)
  }

  const seen = new Set()
  for (const topic of REVIEWS) {
    const papers = await searchOpenReviews(topic, { limit: 4 })
    let taken = 0
    for (const paper of papers) {
      if (taken === 2) break
      if (seen.has(paper.pmcid) || paper.abstract.length < 300 || NOT_RELEVANT.test(paper.title)) continue
      seen.add(paper.pmcid)
      const full = await fetchSections(paper.pmcid).catch(() => [])
      const closing = full.filter((s) => /conclusion|summary|future/i.test(s.heading)).slice(0, 1)
      add(
        {
          id: paper.pmcid.toLowerCase(), kind: 'review', title: paper.title,
          publisher: `${paper.journal}, ${paper.year}`, authors: paper.authors, year: paper.year, doi: paper.doi,
          url: paper.url, licence: paper.licence === 'cc0' ? 'CC0' : 'CC BY',
        },
        [{ heading: 'Abstract', text: paper.abstract }, ...closing],
        4
      )
      taken++
      await wait(500)
    }
  }
}

if (!saved) {
  await collect()
  await writeFile(new URL('corpus.json', OUT), JSON.stringify({ builtAt: today, sources, chunks }, null, 1) + '\n')
}
console.log(`\n${sources.length} sources, ${chunks.length} passages`)


if (saved || process.argv.includes('--embed')) {
  const model = process.env.OPENROUTER_EMBED_MODEL || 'nvidia/nemotron-3.5-embed-1b:free'
  const file = new URL('vectors.json', OUT)
  const old = await readFile(file, 'utf8').then(JSON.parse).catch(() => ({ model, vectors: {} }))
  const input = (c) => `${sources.find((s) => s.id === c.sourceId).title}. ${c.section}\n${c.text}`
  const hash = (c) => createHash('sha1').update(input(c)).digest('hex').slice(0, 16)
  const vectors = Object.fromEntries(chunks.map((c) => [hash(c), old.model === model ? old.vectors[hash(c)] : undefined]).filter(([, v]) => v))
  const missing = chunks.filter((c) => !vectors[hash(c)])
  const save = () => writeFile(file, JSON.stringify({ model, ids: Object.fromEntries(chunks.map((c) => [c.id, hash(c)])), vectors }) + '\n')
  for (let i = 0; i < missing.length; i += 128) {
    const batch = missing.slice(i, i + 128)
    const response = await fetch('https://openrouter.ai/api/v1/embeddings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, input: batch.map(input) }),
      signal: AbortSignal.timeout(120_000),
    })
    const body = await response.json().catch(() => ({}))
    if (!body.data) { console.error('embedding stopped:', response.status, body.error?.message?.slice(0, 200)); break }
    body.data.forEach((row) => {
      // int8 keeps the file small; cosine similarity barely moves.
      const peak = Math.max(...row.embedding.map(Math.abs))
      vectors[hash(batch[row.index])] = Buffer.from(Int8Array.from(row.embedding, (v) => Math.round((v / peak) * 127)).buffer).toString('base64')
    })
    await save()
    console.log(`embedded ${Math.min(i + 128, missing.length)}/${missing.length}`)
  }
  await save()
  console.log(`passages still without an embedding: ${chunks.filter((c) => !vectors[hash(c)]).length}`)
}
