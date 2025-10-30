import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

// Get environment variables with fallbacks
const getEnvVar = (key: string): string | undefined => {
  // Try Vite environment first (works in web)
  try {
    return (import.meta as any).env[key];
  } catch (e) {
    // import.meta not available (Tauri context)
  }

  // Fallback to window object (for Tauri)
  if (typeof window !== 'undefined' && (window as any)[key]) {
    return (window as any)[key];
  }
  return undefined;
};

const supabaseUrl = getEnvVar('VITE_SUPABASE_URL') || 'https://sawgfyqiibabenishnve.supabase.co';
const supabaseAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY') || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNhd2dmeXFpaWJhYmVuaXNobnZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA2MTk0MzEsImV4cCI6MjA3NjE5NTQzMX0.9yFKcdcth4-Lx3jEmt5IOVVA5QJj14JmVKaJmRKaBRA';

console.log('Supabase URL:', supabaseUrl);
console.log('Supabase Key available:', !!supabaseAnonKey);

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

// Helper function to get current user
export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
};

// Helper function to get user profile
export const getUserProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
};
