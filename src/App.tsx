import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api, getStoredToken, setStoredToken, type AuthUser, type DocumentItem } from './api/client';
import { AnnouncementBar } from './components/AnnouncementBar';
import { AuthPage } from './components/AuthPage';
import { ChangePasswordPage } from './components/ChangePasswordPage';
import { WorkspacePage } from './components/WorkspacePage';

export type StudioTheme = 'system' | 'dark' | 'light';

const THEME_STORAGE_KEY = 'rag_studio_theme_v2';

function loadStoredTheme(): StudioTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'system' || saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function resolveAppliedTheme(mode: StudioTheme): 'ember' | 'aurora' {
  if (mode === 'light') return 'aurora';
  if (mode === 'dark') return 'ember';
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: light)').matches
  ) {
    return 'aurora';
  }
  return 'ember';
}

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getStoredToken()));
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [theme, setTheme] = useState<StudioTheme>(() => loadStoredTheme());

  useEffect(() => {
    const apply = () => {
      document.documentElement.setAttribute(
        'data-theme',
        resolveAppliedTheme(theme),
      );
    };

    apply();

    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: light)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    api
      .getMe()
      .then((me) => setUser(me))
      .catch(() => setStoredToken(null))
      .finally(() => setCheckingSession(false));
  }, []);

  const requestLogout = () => {
    setLogoutModalOpen(true);
  };

  const confirmLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (getStoredToken()) {
        await api.logout().catch(() => undefined);
      }
      setStoredToken(null);
      setUser(null);
      setDemoMode(false);
      setDocuments([]);
      setLogoutModalOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  const latestReadyDoc =
    documents
      .filter((d) => Boolean(d.createdAt))
      .sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || ''))
      .find((d) => d.status === 'completed') ||
    documents.find((d) => Boolean(d.createdAt)) ||
    null;

  return (
    <div className="relative min-h-screen text-[var(--text-primary)] lg:h-screen lg:overflow-hidden">
      <div className="ambient-mesh" aria-hidden="true" />

      <div className="relative z-10 flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
        {!checkingSession && user && !user.mustChangePassword && (
          <AnnouncementBar latestDoc={latestReadyDoc} />
        )}

        {checkingSession ? (
          <div className="flex flex-1 items-center justify-center text-sm text-[var(--text-muted)]">
            Restoring session...
          </div>
        ) : user?.mustChangePassword ? (
          <ChangePasswordPage
            user={user}
            onPasswordChanged={(updatedUser) => setUser(updatedUser)}
            onLogout={requestLogout}
          />
        ) : user ? (
          <WorkspacePage
            user={user}
            demoMode={demoMode}
            theme={theme}
            onChangeTheme={setTheme}
            onProfileNameChange={(name) =>
              setUser((prev) => (prev ? { ...prev, name } : prev))
            }
            onProfilePictureChange={(profilePicture) =>
              setUser((prev) => (prev ? { ...prev, profilePicture } : prev))
            }
            onDocumentsChange={setDocuments}
            onLogout={requestLogout}
          />
        ) : (
          <AuthPage
            onAuthenticated={(authUser, isDemo = false) => {
              setUser(authUser);
              setDemoMode(isDemo);
            }}
          />
        )}

        {logoutModalOpen && (
          <div
            onClick={() => {
              if (!loggingOut) setLogoutModalOpen(false);
            }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#000000] p-6 text-white"
          >
            {/* Top-left brand */}
            <div className="text-sm font-bold tracking-tight text-white">
              DocuMind AI
            </div>

            {/* Centered ChatGPT-style confirmation */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="mx-auto flex w-full max-w-[340px] flex-col items-center text-center"
            >
              <h3 className="text-2xl font-semibold tracking-tight text-white">
                Log out of DocuMind AI?
              </h3>

              {user && (
                <div className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-[#0a0a0a] px-4 py-3 text-left">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-600 text-xs font-bold text-white">
                    {user.profilePicture ? (
                      <img
                        src={user.profilePicture}
                        alt={user.name || user.email}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (user.name?.trim() || user.email)
                        .split(/\s+/)
                        .map((part) => part[0]?.toUpperCase() || '')
                        .join('')
                        .slice(0, 2) || 'U'
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {user.name?.trim() && (
                      <div className="truncate text-sm font-semibold text-white">
                        {user.name.trim()}
                      </div>
                    )}
                    <div className="truncate text-xs text-slate-400">
                      {user.email}
                    </div>
                  </div>
                </div>
              )}

              <p className="mt-4 text-xs text-slate-400">
                You&apos;ll need to log in again to access your chats
              </p>

              <div className="mt-5 flex w-full flex-col gap-2.5">
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={confirmLogout}
                  className="smooth-ui inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black hover:bg-slate-200 active:scale-[0.98] disabled:opacity-60"
                >
                  {loggingOut ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Logging out...
                    </>
                  ) : (
                    'Log out'
                  )}
                </button>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setLogoutModalOpen(false)}
                  className="smooth-ui w-full rounded-full border border-white/20 bg-black px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 active:scale-[0.98] disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Bottom spacer / subtle mark */}
            <div className="text-center text-[11px] text-slate-500">
              DocuMind AI • Secure Workspace
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
