// Copies the bundled corpus and its embeddings into Supabase pgvector, after the
// 20261206000000_assistant_corpus.sql migration has been applied.
//   node --env-file=.env.local scripts/assistant/upload-corpus.mjs
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env
if (!url || !key) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.')

const read = async (name) => JSON.parse(await readFile(new URL(`../../src/modules/assistant/corpus/${name}`, import.meta.url), 'utf8'))
const { sources, chunks } = await read('corpus.json')
const { ids, vectors } = await read('vectors.json')

const missing = chunks.filter((c) => !vectors[ids[c.id]])
if (missing.length) throw new Error(`${missing.length} passages have no embedding. Run build-corpus.mjs --embed-only first.`)

const rows = chunks.map((c) => ({
  id: c.id,
  source_id: c.sourceId,
  section: c.section,
  content: c.text,
  source: sources.find((s) => s.id === c.sourceId),
  embedding: JSON.stringify([...new Int8Array(Uint8Array.from(Buffer.from(vectors[ids[c.id]], 'base64')).buffer)]),
  updated_at: new Date().toISOString(),
}))

const client = createClient(url, key, { auth: { persistSession: false } })
for (let i = 0; i < rows.length; i += 50) {
  const { error } = await client.from('assistant_passages').upsert(rows.slice(i, i + 50))
  if (error) throw new Error(error.message)
}
// Passages that left the corpus leave the database too.
const { error } = await client.from('assistant_passages').delete().not('id', 'in', `(${rows.map((r) => `"${r.id}"`).join(',')})`)
if (error) throw new Error(error.message)
console.log(`uploaded ${rows.length} passages`)
