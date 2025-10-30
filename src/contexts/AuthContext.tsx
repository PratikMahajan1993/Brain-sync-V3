import type { User } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthService } from '../services/auth';
import { supabase } from '../services/supabase';
import type { AuthContextType, AuthState, LoginCredentials, RegisterCredentials } from '../types/auth';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  // Initialize auth state
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      console.log('AuthContext: Starting auth initialization...');

      // Add timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        if (isMounted) {
          console.log('AuthContext: Timeout reached, setting loading to false');
          setState(prev => ({ ...prev, loading: false }));
        }
      }, 3000); // 3 second timeout

      try {
        if (isMounted) {
          setState(prev => ({ ...prev, loading: true, error: null }));
        }

        console.log('AuthContext: Testing Supabase connection...');
        const { data: { user: testUser }, error: testError } = await supabase.auth.getUser();
        console.log('AuthContext: Supabase test result - user:', testUser, 'error:', testError);

        if (isMounted) {
          clearTimeout(timeoutId);
          setState({ user: testUser, loading: false, error: null });
          console.log('AuthContext: Auth initialization completed successfully');
        }
      } catch (error) {
        console.log('AuthContext: Auth initialization error:', error);
        if (isMounted) {
          clearTimeout(timeoutId);
          setState({ user: null, loading: false, error: null });
          console.log('AuthContext: Auth initialization completed with no user');
        }
      }
    };

    initializeAuth();

    // Listen to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setState(prev => ({ ...prev, user: session?.user || null, loading: false }));
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (credentials: LoginCredentials) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const user = await AuthService.login(credentials);
      setState({ user, loading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      setState(prev => ({ ...prev, loading: false, error: errorMessage }));
      throw error;
    }
  };

  const register = async (credentials: RegisterCredentials) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const user = await AuthService.register(credentials);
      setState({ user, loading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      setState(prev => ({ ...prev, loading: false, error: errorMessage }));
      throw error;
    }
  };

  const logout = async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      await AuthService.logout();
      setState({ user: null, loading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Logout failed';
      setState(prev => ({ ...prev, loading: false, error: errorMessage }));
      throw error;
    }
  };

  const updateProfile = async (updates: Partial<User>) => {
    if (!state.user) throw new Error('No user logged in');

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const updatedUser = await AuthService.updateProfile(state.user.id, updates);
      setState(prev => ({ ...prev, user: updatedUser, loading: false, error: null }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Profile update failed';
      setState(prev => ({ ...prev, loading: false, error: errorMessage }));
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      await AuthService.resetPassword(email);
      setState(prev => ({ ...prev, loading: false, error: null }));
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Password reset failed';
      setState(prev => ({ ...prev, loading: false, error: errorMessage }));
      throw error;
    }
  };

  const value: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    updateProfile,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
