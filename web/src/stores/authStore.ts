import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Role } from '@/config/roles'

/**
 * Who is signed in, for the interface. Nothing secret is kept here: the session itself lives in an httpOnly cookie
 * that page scripts cannot read, and the server decides on every request whether it is still valid.
 */
export interface Session {
  sessionId: string
  /** The session's absolute end; the server also ends it after idleMinutes without activity. */
  expiresAt: string
  idleMinutes: number
  userId: string
  email: string
  fullName: string
  role: Role
}

/** Why the last session ended, shown once on the sign-in page. */
export type SessionEndReason = 'expired' | 'signed-out'

interface AuthState {
  session: Session | null
  endReason: SessionEndReason | null
  signIn: (session: Session) => void
  /** The person signed out on purpose. */
  signOut: () => void
  /** The server no longer accepts the session (idle, expired, revoked or deactivated). */
  sessionEnded: () => void
  clearEndReason: () => void
}

const isExpired = (session: Session) => new Date(session.expiresAt).getTime() <= Date.now()

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      endReason: null,
      signIn: (session) => set({ session, endReason: null }),
      signOut: () => set({ session: null, endReason: 'signed-out' }),
      sessionEnded: () => set((state) => (state.session ? { session: null, endReason: 'expired' } : state)),
      clearEndReason: () => set({ endReason: null }),
    }),
    {
      name: 'nsbm-icu-auth',
      // Version 1: sessions moved to cookies. Older stored sessions (with a bearer token) are discarded.
      version: 1,
      migrate: () => ({ session: null, endReason: null }),
      partialize: (state) => ({ session: state.session }),
      onRehydrateStorage: () => (state) => {
        if (state?.session && (isExpired(state.session) || !state.session.sessionId)) state.sessionEnded()
      },
    },
  ),
)

export const useSession = () => useAuthStore((s) => s.session)
