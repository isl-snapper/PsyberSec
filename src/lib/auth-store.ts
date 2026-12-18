import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  guest: boolean;
  initialize: () => void;
  enterGuestMode: () => Promise<void>;
  signOut: () => Promise<void>;
}

const GUEST_SESSION_KEY = 'psybersec-guest-session';

// One shared store — every page/component reads auth state from here
// rather than each re-subscribing to Supabase's auth listener independently.

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  loading: true,
  guest: false,
  initialize: () => {
    if (sessionStorage.getItem(GUEST_SESSION_KEY) === 'true') {
      set({ guest: true, loading: false });
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      set({ session: data.session, user: data.session?.user ?? null, loading: false, guest: false });
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session) sessionStorage.removeItem(GUEST_SESSION_KEY);
      set({ session, user: session?.user ?? null, loading: false, guest: false });
    });
  },
  enterGuestMode: async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut();
    sessionStorage.setItem(GUEST_SESSION_KEY, 'true');
    set({ session: null, user: null, loading: false, guest: true });
  },
  signOut: async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut();
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    set({ session: null, user: null, guest: false });
  },
}));
