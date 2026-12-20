import { useEffect, useState } from 'react';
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

  const handleLogout = async () => {
    if (getStoredToken()) {
      await api.logout().catch(() => undefined);
    }
    setStoredToken(null);
    setUser(null);
    setDemoMode(false);
    setDocuments([]);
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
            onLogout={handleLogout}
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
            onLogout={handleLogout}
          />
        ) : (
          <AuthPage
            onAuthenticated={(authUser, isDemo = false) => {
              setUser(authUser);
              setDemoMode(isDemo);
            }}
          />
        )}
      </div>
    </div>
  );
}

export default App;
