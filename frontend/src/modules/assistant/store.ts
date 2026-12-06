// Chooses where passages come from: Supabase pgvector when a project is set up
// and answers, the bundled corpus otherwise.
import { createClient } from '@supabase/supabase-js'
import { searchLocal, tokenise } from './retrieval'
import type { Passage } from './types'

interface Row {
  id: string
  source_id: string
  section: string
  content: string
  similarity: number
  source: Passage['source']
}

export function supabaseStoreConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  return Boolean(url && !url.includes('placeholder') && env.SUPABASE_SERVICE_ROLE_KEY)
}

export async function searchPassages(question: string, vector: number[] | null, limit = 6): Promise<Passage[]> {
  if (vector && supabaseStoreConfigured()) {
    try {
      const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
      const { data, error } = await client
        .rpc('match_assistant_passages', { query_embedding: JSON.stringify(vector), match_count: limit })
        .abortSignal(AbortSignal.timeout(5000))
      if (error) throw new Error(error.code)
      const terms = [...new Set(tokenise(question))]
      const rows = (data ?? []) as Row[]
      if (rows.length) {
        return rows.map((row) => {
          const words = new Set(tokenise(`${row.source.title} ${row.section} ${row.content}`))
          return {
            id: row.id, sourceId: row.source_id, section: row.section, text: row.content,
            source: row.source, similarity: row.similarity,
            coverage: terms.length ? terms.filter((t) => words.has(t)).length / terms.length : 0,
          }
        })
      }
    } catch (error) {
      console.warn('[assistant] database search unavailable, using bundled corpus', error instanceof Error ? error.message : '')
    }
  }
  return searchLocal(question, vector, limit)
}
