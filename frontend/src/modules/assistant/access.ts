// The proxy lets every /api path through, so this endpoint checks for itself:
// same-origin, and the same notion of "signed in" that the proxy uses.
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

export function sameOrigin(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false
  const origin = request.headers.get('origin')
  if (!origin) return false
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export function clientAddress(request: Request): string {
  return request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
}

/** The signed-in caller's rate-limit key, or null when not signed in. */
export async function signedInCaller(request: Request): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (url?.trim() && key?.trim() && !url.includes('placeholder')) {
    try {
      const supabase = await createClient()
      const { data, error } = await supabase.auth.getUser()
      return data.user && !error ? `user:${data.user.id}` : null
    } catch {
      return null
    }
  }
  // Demo mode, matching lib/supabase/middleware.ts.
  const demo = (await cookies()).get('lungent_auth_demo')?.value === 'true'
  return demo ? `demo:${clientAddress(request)}` : null
}
