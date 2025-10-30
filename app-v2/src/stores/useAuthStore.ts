import { supabase } from '@shared/services/supabase';
import { User } from '@supabase/supabase-js';
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;

  // Actions
  initialize: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        user: null,
        loading: true,
        error: null,

        initialize: async () => {
          set({ loading: true, error: null }, false, 'auth/initialize/start');

          try {
            const { data: { user } } = await supabase.auth.getUser();
            set({ user, loading: false }, false, 'auth/initialize/success');

            // Set up auth state listener
            supabase.auth.onAuthStateChange((_, session) => {
              set({ user: session?.user || null, loading: false }, false, 'auth/stateChange');
            });
          } catch (err) {
            console.error('Auth initialization error:', err);
            set({ user: null, loading: false, error: null }, false, 'auth/initialize/error');
          }
        },

        signIn: async (email, password) => {
          set({ loading: true, error: null }, false, 'auth/signIn/start');

          try {
            const { error } = await supabase.auth.signInWithPassword({ email, password });

            if (error) {
              set({ loading: false, error: error.message }, false, 'auth/signIn/error');
              throw error;
            }

            set({ loading: false, error: null }, false, 'auth/signIn/success');
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to sign in';
            set({ loading: false, error: message }, false, 'auth/signIn/catch');
            throw error;
          }
        },

        signUp: async (email, password) => {
          set({ loading: true, error: null }, false, 'auth/signUp/start');

          try {
            const { error } = await supabase.auth.signUp({ email, password });

            if (error) {
              set({ loading: false, error: error.message }, false, 'auth/signUp/error');
              throw error;
            }

            set({ loading: false, error: null }, false, 'auth/signUp/success');
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to sign up';
            set({ loading: false, error: message }, false, 'auth/signUp/catch');
            throw error;
          }
        },

        signOut: async () => {
          set({ loading: true, error: null }, false, 'auth/signOut/start');

          try {
            const { error } = await supabase.auth.signOut();

            if (error) {
              set({ loading: false, error: error.message }, false, 'auth/signOut/error');
              throw error;
            }

            set({ user: null, loading: false, error: null }, false, 'auth/signOut/success');
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to sign out';
            set({ loading: false, error: message }, false, 'auth/signOut/catch');
            throw error;
          }
        },

        setUser: (user) => set({ user }, false, 'auth/setUser'),
        setLoading: (loading) => set({ loading }, false, 'auth/setLoading'),
        setError: (error) => set({ error }, false, 'auth/setError'),
      }),
      {
        name: 'brain-sync-auth',
        partialize: (state) => ({ user: state.user }), // Only persist user
      }
    ),
    { name: 'AuthStore' }
  )
);

// Initialize auth on app load
if (typeof window !== 'undefined') {
  useAuthStore.getState().initialize();
}

