import { useState, type FormEvent } from 'react';
import { ArrowRight, Flame, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { api, type AuthUser } from '../api/client';
import { resolveRoleForEmail, SUPER_ADMIN_EMAIL } from '../utils/rbac';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser, demoMode?: boolean) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user =
        mode === 'signin'
          ? await api.login(email.trim(), password)
          : await api.register(email.trim(), password, name.trim() || undefined);
      const role = user.role ?? resolveRoleForEmail(user.email);
      onAuthenticated({ ...user, role }, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center p-4 sm:p-8">
      <div className="glass-surface-strong grid w-full grid-cols-1 overflow-hidden rounded-3xl shadow-2xl lg:grid-cols-2">
        {/* Left Brand / Value Panel */}
        <div className="flex flex-col justify-between gap-8 border-b border-[var(--glass-border)] p-6 sm:p-10 lg:border-b-0 lg:border-r">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/25 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-300">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              DocuMind AI • Private Knowledge Workspace
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Ask your documents anything — with grounded citations.
            </h1>

            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              Upload PDFs, DOCX, TXT, or CSV files. Documents are cleaned, chunked, embedded with Jina v3, and answered with verified inline citations.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="glass-surface space-y-1.5 rounded-2xl p-4">
              <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Role-Based Access
              </div>
              <p className="leading-relaxed text-[var(--text-muted)]">
                Super Admin, Admin, and Employee permissions with private per-user chat history.
              </p>
            </div>

            <div className="glass-surface space-y-1.5 rounded-2xl p-4">
              <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                <Sparkles className="h-4 w-4 text-orange-400" />
                Citation Inspector
              </div>
              <p className="leading-relaxed text-[var(--text-muted)]">
                Every AI response links directly to [1] [2] source chunks in a slide-over drawer.
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-sm space-y-6">
            <div>
              <div className="glass-surface mb-5 flex rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`smooth-ui flex-1 rounded-lg py-2 text-xs font-semibold ${
                    mode === 'signin'
                      ? 'primary-gradient text-white shadow-md'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`smooth-ui flex-1 rounded-lg py-2 text-xs font-semibold ${
                    mode === 'signup'
                      ? 'primary-gradient text-white shadow-md'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {mode === 'signin' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {mode === 'signin'
                  ? 'Sign in with your email and password to open DocuMind AI.'
                  : 'Register a new account to start searching your knowledge base.'}
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name (optional)"
                    className="glass-surface smooth-ui w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="glass-surface smooth-ui w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                    Password
                  </label>
                  <span className="font-mono-meta flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                    <Lock className="h-3 w-3" /> Min 6+ chars
                  </span>
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="glass-surface smooth-ui w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="primary-gradient smooth-ui flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 hover:opacity-95 disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign In & Open Workspace'
                    : 'Create Account & Start'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="space-y-2 border-t border-[var(--glass-border)] pt-4 text-center">
              <p className="text-[11px] text-[var(--text-muted)]">
                New accounts default to <span className="text-[var(--text-secondary)]">Employee</span>. Super Admin (
                <span className="text-amber-400">{SUPER_ADMIN_EMAIL}</span>) manages roles.
              </p>
              <button
                type="button"
                onClick={() =>
                  onAuthenticated(
                    {
                      id: 'demo-user',
                      email: SUPER_ADMIN_EMAIL,
                      role: 'super_admin',
                    },
                    true,
                  )
                }
                className="smooth-ui text-xs font-medium text-orange-400 hover:text-orange-300"
              >
                Preview Inner Workspace UI without backend login →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
