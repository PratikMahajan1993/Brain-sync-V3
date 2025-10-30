import React, { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { signInWithEmail, signUpWithEmail } from '../services/auth';

export const AuthPage: React.FC = () => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const action = mode === 'signin' ? signInWithEmail : signUpWithEmail;
    const res = await action(email.trim(), password);
    if (!res.ok) setError(res.error || 'Authentication failed');
    setLoading(false);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 text-text overflow-hidden">
      {/* Animated background orbs (subtle) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="absolute -top-16 -left-16 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-20 -right-20 w-[28rem] h-[28rem] bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="w-full max-w-md relative z-10">
        <Card>
          <CardHeader>
            <h1 className="text-2xl font-bold">Welcome to Brain Sync</h1>
            <p className="text-sm text-textMuted mt-1">{mode === 'signin' ? 'Sign in to continue' : 'Create your account'}</p>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              {error && <div className="text-sm text-danger">{error}</div>}
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required />
              <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              <Button variant="primary" className="w-full" type="submit" loading={loading} disabled={loading}>
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </Button>
              <Button variant="outline" className="w-full" type="button" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
                {mode === 'signin' ? 'Create Account' : 'Have an account? Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

