import { supabase } from '@shared/services/supabase';
import { User } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export function useAuthV2() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (mounted) setState({ user, loading: false, error: null });
      } catch (err) {
        if (mounted) setState({ user: null, loading: false, error: null });
      }
    };

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (mounted) setState(prev => ({ ...prev, user: session?.user || null, loading: false }));
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setState(prev => ({ ...prev, loading: false, error: error.message }));
      throw error;
    }
    setState(prev => ({ ...prev, loading: false }));
  };

  const signUp = async (email: string, password: string) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setState(prev => ({ ...prev, loading: false, error: error.message }));
      throw error;
    }
    setState(prev => ({ ...prev, loading: false }));
  };

  const signOut = async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    const { error } = await supabase.auth.signOut();
    if (error) {
      setState(prev => ({ ...prev, loading: false, error: error.message }));
      throw error;
    }
    setState({ user: null, loading: false, error: null });
  };

  return { ...state, signIn, signUp, signOut };
}

