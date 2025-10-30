import type { LoginCredentials, RegisterCredentials, User } from '../types/auth';
import { supabase } from './supabase';

export class AuthService {
  // Login with email and password
  static async login(credentials: LoginCredentials): Promise<User> {
    const { email, password } = credentials;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    if (!data.user) throw new Error('No user returned from login');

    // Get user profile
    const profile = await this.getUserProfile(data.user.id);
    return profile;
  }

  // Register new user
  static async register(credentials: RegisterCredentials): Promise<User> {
    const { email, password, display_name } = credentials;

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('No user returned from registration');

    // Create user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        display_name,
        avatar_url: null,
      } as any)
      .select()
      .single();

    if (profileError) throw profileError;

    // Convert profile to User format
    return {
      id: profile.id,
      email: authData.user.email || '',
      display_name: profile.full_name || profile.username || '',
      avatar_url: profile.avatar_url || undefined,
      created_at: profile.created_at || '',
      updated_at: profile.updated_at || '',
      aud: authData.user.aud,
      role: authData.user.role,
      app_metadata: authData.user.app_metadata,
      user_metadata: authData.user.user_metadata,
      identities: authData.user.identities,
      factors: authData.user.factors
    };
  }

  // Logout current user
  static async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  // Get current user profile
  static async getCurrentUser(): Promise<User | null> {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) {
        // Don't throw error for missing session - it's normal for new users
        if (error.message.includes('Auth session missing')) {
          return null;
        }
        throw error;
      }
      if (!user) return null;

      return this.getUserProfile(user.id);
    } catch (error) {
      // Handle session missing gracefully
      if (error instanceof Error && error.message.includes('Auth session missing')) {
        return null;
      }
      throw error;
    }
  }

  // Get user profile by ID
  static async getUserProfile(userId: string): Promise<User> {
    // Get user data from auth
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error('No user found');

    // Get profile data
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError) throw profileError;

    // Convert profile data to User type
    return {
      id: profile.id,
      email: userData.user.email || '',
      display_name: profile.full_name || profile.username || '',
      avatar_url: profile.avatar_url || undefined,
      created_at: profile.created_at || '',
      updated_at: profile.updated_at || '',
      aud: userData.user.aud,
      role: userData.user.role,
      app_metadata: userData.user.app_metadata,
      user_metadata: userData.user.user_metadata,
      identities: userData.user.identities,
      factors: userData.user.factors
    };
  }

  // Update user profile
  static async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    const { data, error } = await (supabase as any)
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Reset password
  static async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) throw error;
  }

  // Listen to auth state changes
  static onAuthStateChange(callback: (user: User | null) => void) {
    return supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        try {
          const profile = await this.getUserProfile(session.user.id);
          callback(profile);
        } catch (error) {
          console.error('Error fetching user profile:', error);
          callback(null);
        }
      } else {
        callback(null);
      }
    });
  }
}
