export interface User {
  id: string;
  email?: string;
  display_name?: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
  // Additional Supabase fields
  aud?: string;
  role?: string;
  app_metadata?: any;
  user_metadata?: any;
  identities?: any[];
  factors?: any[];
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  display_name: string;
}

export interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}
