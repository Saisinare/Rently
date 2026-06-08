import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_KEY!

/**
 * Creates a Supabase client that uses Clerk's session token for authentication.
 *
 * Uses the new native third-party auth integration (not the deprecated JWT template).
 * Clerk is configured as a third-party auth provider in Supabase Dashboard,
 * and Supabase verifies JWTs via Clerk's JWKS endpoint automatically.
 */
export function createClerkSupabaseClient(
  getToken: () => Promise<string | null>,
) {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      fetch: async (url, options = {}) => {
        // Pass the Clerk session token directly — no template needed
        const clerkToken = await getToken()
        const headers = new Headers(options?.headers as HeadersInit)
        if (clerkToken) {
          headers.set('Authorization', `Bearer ${clerkToken}`)
        }
        return fetch(url, { ...options, headers })
      }
    }
  });
}
