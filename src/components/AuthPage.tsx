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
    <div className="grid min-h-[100dvh] w-full flex-1 grid-cols-1 overflow-y-auto bg-[#000000] lg:h-[100dvh] lg:grid-cols-12 lg:overflow-hidden">
      {/* Left Royal Blue Showcase Panel (Desktop Split Only — Seamless Single Screen on Mobile) */}
      <div
        className="animate-gradient-run relative hidden flex-col justify-between gap-8 overflow-hidden p-10 text-white lg:col-span-6 lg:flex lg:rounded-r-[56px] lg:p-12"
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

            <h1 className="max-w-md text-2xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-3xl lg:text-4xl">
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
          <div className="mx-auto w-full max-w-lg space-y-3 lg:max-w-none">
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

        {/* Right Sign In Panel (Full Seamless Screen on Mobile/Tablet) */}
        <div
          className="flex min-h-[100dvh] flex-col items-center justify-center gap-6 px-5 py-8 sm:gap-8 sm:p-10 lg:col-span-6 lg:min-h-0 lg:p-12"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(29, 78, 216, 0.34), transparent 55%), radial-gradient(circle at 92% 75%, rgba(30, 58, 138, 0.22), transparent 50%), #000000',
          }}
        >
          {/* Mobile/Tablet unified brand header (no split partition) */}
          <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center sm:max-w-md lg:hidden">
            <div className="flex w-full items-center justify-between">
              <div className="flex items-center gap-2.5 text-left">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-900 text-white shadow-lg shadow-blue-900/40 sm:h-10 sm:w-10">
                  <Flame className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold leading-tight text-white sm:text-base">
                    DocuMind AI
                  </div>
                  <div className="text-[10px] text-blue-200/70 sm:text-xs">
                    Private Knowledge Workspace
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/25 bg-blue-950/50 px-2.5 py-1 text-[10px] font-medium text-blue-100 sm:text-xs">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                Live
              </span>
            </div>

            {/* Tablet-only seamless hero artwork (fills vertical space naturally with zero split line) */}
            <div className="hidden w-full flex-col items-center gap-3 sm:flex">
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
                Ask your documents{' '}
                <span className="text-blue-400">{typedWord}</span>
              </h1>
              <div className="w-full max-w-md overflow-hidden mix-blend-screen">
                <img
                  src={ragHeroImg}
                  alt="RAG pipeline converting documents into verified cited answers"
                  className="block h-auto w-full scale-[1.06] object-cover object-center"
                  style={{
                    filter: 'brightness(0.95) contrast(1.32) saturate(1.18)',
                    WebkitMaskImage:
                      'linear-gradient(to bottom, transparent 0%, black 18%, black 92%, transparent 100%)',
                    maskImage:
                      'linear-gradient(to bottom, transparent 0%, black 18%, black 92%, transparent 100%)',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="w-full max-w-sm space-y-6 rounded-3xl border border-blue-500/20 bg-white/[0.03] p-6 shadow-2xl backdrop-blur-xl sm:max-w-md sm:p-8 lg:max-w-sm lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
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

          {/* Mobile-only subtle footer */}
          <p className="text-center text-[11px] text-slate-500 lg:hidden">
            © DocuMind AI • Internal use only
          </p>
        </div>
    </div>
  );
}
