import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Flame, Loader2, Lock, Mail } from 'lucide-react';
import ragHeroImg from '../assets/rag-hero.jpg';
import { api, type AuthUser } from '../api/client';
import { resolveRoleForEmail } from '../utils/rbac';

const HERO_WORDS = ['anything.', 'instantly.', 'accurately.'] as const;

interface AuthPageProps {
  onAuthenticated: (user: AuthUser, demoMode?: boolean) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wordIndex, setWordIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = HERO_WORDS[wordIndex];
    const delay = !deleting && charCount === word.length
      ? 1400
      : deleting
        ? 55
        : 95;

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (charCount < word.length) {
          setCharCount((c) => c + 1);
        } else {
          setDeleting(true);
        }
      } else if (charCount > 0) {
        setCharCount((c) => c - 1);
      } else {
        setDeleting(false);
        setWordIndex((i) => (i + 1) % HERO_WORDS.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [wordIndex, charCount, deleting]);

  const typedWord = HERO_WORDS[wordIndex].slice(0, charCount);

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
    <div className="grid min-h-screen w-full flex-1 grid-cols-1 bg-[#000000] lg:grid-cols-12">
      {/* Left Royal Blue Showcase Panel */}
      <div
        className="animate-gradient-run relative flex flex-col justify-between gap-8 overflow-hidden p-6 text-white sm:p-10 lg:col-span-6 lg:rounded-r-[56px] lg:p-12"
        style={{
          background:
            'radial-gradient(circle at 15% 20%, rgba(59, 130, 246, 0.38), transparent 45%), linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 40%, #0b1630 75%, #020617 100%)',
        }}
      >
          {/* Animated Ambient Orb */}
          <div
            aria-hidden="true"
            className="animate-glow-pulse pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/25 blur-3xl"
          />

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

          {/* Half-Circle Arc Format Badges (Fade In Top -> Fade Out Bottom, No Lines) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-24 top-10 hidden h-64 w-36 items-center justify-center sm:flex"
          >
            <div className="relative flex h-full w-full items-center justify-center">
              <span className="font-mono-meta animate-arc-1 absolute rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                TXT
              </span>
              <span className="font-mono-meta animate-arc-2 absolute rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                PDF
              </span>
              <span className="font-mono-meta animate-arc-3 absolute rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                DOCX
              </span>
              <span className="font-mono-meta animate-arc-4 absolute rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                CSV
              </span>
            </div>
          </div>

          <div className="relative z-10 space-y-5">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-blue-900 shadow-md">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold leading-tight text-white">
                  DocuMind AI
                </div>
                <div className="text-[11px] text-blue-100/75">
                  Private Knowledge Workspace
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] font-medium text-blue-100 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Private Knowledge Workspace
            </div>

            <h1 className="max-w-md text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl">
              Ask your documents{' '}
              <span className="inline-flex min-w-[9ch] items-center text-black">
                <span>{typedWord}</span>
                <span className="ml-0.5 inline-block h-[0.85em] w-[3px] animate-pulse rounded-full bg-black" />
              </span>
            </h1>

            <p className="max-w-md text-xs leading-relaxed text-blue-100/80 sm:text-sm">
              Get answers grounded in your own files, with a citation on every
              claim so you can check the source in one click.
            </p>
          </div>

          {/* Seamless Floating 3D RAG Pipeline (Background Erased via Screen Blend) */}
          <div className="space-y-3">
            <div className="group relative overflow-hidden mix-blend-screen">
              <img
                src={ragHeroImg}
                alt="RAG pipeline converting PDF, CSV, DOCX, and TXT documents into verified cited answers"
                className="block h-auto w-full scale-[1.06] object-cover object-center transition-transform duration-700 group-hover:scale-[1.09]"
                style={{
                  filter: 'brightness(0.95) contrast(1.32) saturate(1.18)',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, transparent 0%, black 18%, black 92%, transparent 100%)',
                  maskImage:
                    'linear-gradient(to bottom, transparent 0%, black 18%, black 92%, transparent 100%)',
                }}
              />
            </div>

            <p className="relative z-10 text-[11px] text-blue-100/60">
              © DocuMind AI • Internal use only
            </p>
          </div>
        </div>

        {/* Right Sign In Panel */}
        <div
          className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6 lg:p-12"
          style={{
            background:
              'radial-gradient(circle at 92% 45%, rgba(29, 78, 216, 0.2), transparent 52%), radial-gradient(circle at 0% 50%, rgba(30, 58, 138, 0.16), transparent 42%), #000000',
          }}
        >
          <div className="w-full max-w-sm space-y-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-400">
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
                    className="smooth-ui w-full rounded-xl border border-blue-900/50 bg-[#050b18] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-200">
                    Password
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Min 8 characters
                  </span>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="smooth-ui w-full rounded-xl border border-blue-900/50 bg-[#050b18] py-2.5 pl-10 pr-14 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="smooth-ui absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-400 hover:text-blue-200"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="smooth-ui flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/60 hover:bg-blue-700 active:scale-[0.98] active:bg-blue-950 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in to workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
    </div>
  );
}
