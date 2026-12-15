import { useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken, type AuthUser, type DocumentItem } from './api/client';
import { AnnouncementBar } from './components/AnnouncementBar';
import { AuthPage } from './components/AuthPage';
import { ChangePasswordPage } from './components/ChangePasswordPage';
import { WorkspacePage } from './components/WorkspacePage';

export type StudioTheme = 'ember' | 'jade' | 'aurora';

const THEME_STORAGE_KEY = 'rag_studio_theme_v1';
const THEME_ORDER: StudioTheme[] = ['ember', 'jade', 'aurora'];

function loadStoredTheme(): StudioTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'ember' || saved === 'jade' || saved === 'aurora') {
      return saved;
    }
  } catch {
    // ignore storage errors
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
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleCycleTheme = () => {
    setTheme((prev) => {
      const idx = THEME_ORDER.indexOf(prev);
      return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    });
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    api
      .getMe()
      .then((me) => setUser(me))
      .catch(() => setStoredToken(null))
      .finally(() => setCheckingSession(false));
  }, []);

  const handleLogout = () => {
    if (getStoredToken()) {
      api.logout().catch(() => undefined);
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
            onCycleTheme={handleCycleTheme}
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
