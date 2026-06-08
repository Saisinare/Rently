import { create } from 'zustand'
import { createClerkSupabaseClient } from '@/utils/supabase'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SupabaseUser {
  id: string
  clerk_id: string
  email: string
  first_name: string | null
  last_name: string | null
  avatar_url: string | null
  is_admin: boolean
  created_at: string
}

interface UserState {
  /** The current user profile from Supabase, or null if not yet synced */
  user: SupabaseUser | null
  /** Whether a sync operation is in progress */
  isLoading: boolean
  /**
   * Upserts the Clerk user into the Supabase `users` table and stores the
   * result. Call this after sign-up, sign-in, or on every app launch.
   */
  fetchAndSyncUser: (
    getToken: () => Promise<string | null>,
    clerkUser: {
      id: string
      emailAddresses: { emailAddress: string }[]
      firstName: string | null
      lastName: string | null
      imageUrl: string | null
    },
  ) => Promise<void>
  /** Clears user state on sign-out */
  clearUser: () => void
  /** Upgrades the user to a Rently Partner (is_admin = true) */
  becomeAdmin: (getToken: () => Promise<string | null>) => Promise<void>
}

// ── Store ─────────────────────────────────────────────────────────────────────

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  isLoading: false,

  fetchAndSyncUser: async (getToken, clerkUser) => {
    set({ isLoading: true })

    try {
      const supabase = createClerkSupabaseClient(getToken)

      // Upsert: insert the user if they don't exist, update if they do.
      // Conflict resolution is based on `clerk_id` (unique column).
      const { data, error } = await supabase
        .from('users')
        .upsert(
          {
            clerk_id: clerkUser.id,
            email: clerkUser.emailAddresses[0]?.emailAddress ?? '',
            first_name: clerkUser.firstName ?? null,
            last_name: clerkUser.lastName ?? null,
            avatar_url: clerkUser.imageUrl ?? null,
          },
          { onConflict: 'clerk_id' },
        )
        .select()
        .single()

      if (error) {
        console.error('[UserStore] Upsert error:', error.message)
        set({ isLoading: false })
        return
      }

      set({ user: data as SupabaseUser, isLoading: false })
      console.log('[UserStore] User synced:', data)
    } catch (err: any) {
      console.error('[UserStore] fetchAndSyncUser error:', err?.message)
      set({ isLoading: false })
    }
  },

  clearUser: () => set({ user: null, isLoading: false }),

  becomeAdmin: async (getToken) => {
    const user = get().user;
    if (!user) return;

    set({ isLoading: true });
    try {
      const supabase = createClerkSupabaseClient(getToken);
      const { error } = await supabase
        .from('users')
        .update({ is_admin: true })
        .eq('clerk_id', user.clerk_id);

      if (error) {
        console.error('[UserStore] becomeAdmin error:', error.message);
        set({ isLoading: false });
        return;
      }

      set({ user: { ...user, is_admin: true }, isLoading: false });
      console.log('[UserStore] User upgraded to Partner');
    } catch (err: any) {
      console.error('[UserStore] becomeAdmin exception:', err?.message);
      set({ isLoading: false });
    }
  },
}))
