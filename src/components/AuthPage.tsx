import { useState, type FormEvent } from 'react';
import { ArrowRight, Flame, Lock, Mail } from 'lucide-react';
import { api, type AuthUser } from '../api/client';
import { resolveRoleForEmail } from '../utils/rbac';

interface AuthPageProps {
  onAuthenticated: (user: AuthUser, demoMode?: boolean) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await api.login(email.trim(), password);
      const role = user.role ?? resolveRoleForEmail(user.email);
      onAuthenticated({ ...user, role }, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen w-full flex-1 grid-cols-1 bg-[#080305] lg:grid-cols-12">
      {/* Left Crimson Showcase Panel */}
      <div
        className="relative flex flex-col justify-between gap-8 overflow-hidden p-6 text-white sm:p-10 lg:col-span-6 lg:rounded-r-[56px] lg:p-12"
        style={{
          background:
            'radial-gradient(circle at 15% 20%, rgba(244, 63, 94, 0.35), transparent 45%), linear-gradient(145deg, #c81e46 0%, #881337 38%, #3f0917 82%, #18050a 100%)',
        }}
      >
          {/* Subtle dot grid overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.35) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          {/* Floating format badges */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden sm:block"
          >
            <span className="font-mono-meta absolute right-24 top-8 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">
              TXT
            </span>
            <span className="font-mono-meta absolute right-8 top-24 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">
              PDF
            </span>
            <span className="font-mono-meta absolute right-10 top-48 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">
              DOCX
            </span>
            <span className="font-mono-meta absolute right-24 top-64 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">
              CSV
            </span>
          </div>

          <div className="relative z-10 space-y-5">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-rose-600 shadow-md">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold leading-tight text-white">
                  DocuMind AI
                </div>
                <div className="text-[11px] text-rose-100/75">
                  Private Knowledge Workspace
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] font-medium text-rose-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Private Knowledge Workspace
            </div>

            <h1 className="max-w-md text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl">
              Ask your documents{' '}
              <span className="inline-block rounded-lg bg-white/15 px-2 py-0.5">
                anything.
              </span>
            </h1>

            <p className="max-w-md text-xs leading-relaxed text-rose-100/80 sm:text-sm">
              Get answers grounded in your own files, with a citation on every
              claim so you can check the source in one click.
            </p>
          </div>

          {/* Grounded Q&A Preview Card */}
          <div className="relative z-10 space-y-3">
            <div className="rounded-2xl bg-white/95 p-4 text-slate-900 shadow-2xl">
              <div className="mb-3 flex justify-end">
                <span className="rounded-full bg-[#120d10] px-3.5 py-1.5 text-[11px] font-medium text-white shadow">
                  What&apos;s our leave carry-forward limit?
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-rose-600 text-[11px] font-bold text-white">
                  D
                </div>
                <div className="space-y-2.5 text-xs leading-relaxed text-slate-700">
                  <p>
                    Up to 10 unused days roll over each year{' '}
                    <span className="font-mono-meta inline-flex items-center rounded bg-rose-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                      1
                    </span>
                    , and balances are reviewed every April{' '}
                    <span className="font-mono-meta inline-flex items-center rounded bg-rose-100 px-1.5 py-0.2 text-[10px] font-bold text-rose-700">
                      2
                    </span>
                    .
                  </p>

                  <div className="rounded-xl border-l-2 border-rose-600 bg-slate-100 px-3 py-2 text-[11px]">
                    <div className="font-mono-meta font-semibold text-rose-700">
                      [1] HR_Policy_2026.pdf · p. 12
                    </div>
                    <div className="mt-0.5 text-slate-500">
                      &ldquo;Unused leaves carry forward up to a maximum of 10
                      days...&rdquo;
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-rose-100/60">
              © DocuMind AI • Internal use only
            </p>
          </div>
        </div>

        {/* Right Sign In Panel */}
        <div
          className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6 lg:p-12"
          style={{
            background:
              'radial-gradient(circle at 92% 45%, rgba(190, 18, 60, 0.24), transparent 52%), radial-gradient(circle at 0% 50%, rgba(159, 18, 57, 0.16), transparent 42%), #080305',
          }}
        >
          <div className="w-full max-w-sm space-y-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-rose-400">
                Secure Sign In
              </div>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Welcome back
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Sign in with your work email to open the DocuMind AI workspace.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-200">
                  Work email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="smooth-ui w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 focus:border-rose-500/70 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-200">
                    Password
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Min 6 characters
                  </span>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="smooth-ui w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-14 text-sm text-white placeholder-slate-500 focus:border-rose-500/70 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="smooth-ui absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-rose-400 hover:text-rose-300"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="smooth-ui flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-600/30 hover:opacity-95 disabled:opacity-60"
                style={{
                  background:
                    'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',
                }}
              >
                {loading ? 'Signing in...' : 'Sign in to workspace'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
    </div>
  );
}
