import { useState, type FormEvent } from 'react';
import { LockKeyhole, LogOut, ShieldAlert } from 'lucide-react';
import { api, type AuthUser } from '../api/client';

interface ChangePasswordPageProps {
  user: AuthUser;
  onPasswordChanged: (updatedUser: AuthUser) => void;
  onLogout: () => void;
}

export function ChangePasswordPage({
  user,
  onPasswordChanged,
  onLogout,
}: ChangePasswordPageProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword === currentPassword) {
      setError('New password must be different from your temporary password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      onPasswordChanged({
        ...user,
        ...res.user,
        mustChangePassword: false,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update password.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <div className="glass-surface-strong w-full max-w-md rounded-3xl p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="primary-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md shadow-orange-500/20">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-[var(--text-primary)]">
                Set new password
              </h1>
              <p className="font-mono-meta text-xs text-[var(--text-muted)]">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="glass-surface smooth-ui inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>

        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            You must replace your temporary password before accessing DocuMind AI.
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block font-semibold text-[var(--text-secondary)]">
              Current Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter temporary password"
              className="glass-surface smooth-ui w-full rounded-xl px-3.5 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[var(--text-secondary)]">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="glass-surface smooth-ui w-full rounded-xl px-3.5 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[var(--text-secondary)]">
              Confirm Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="glass-surface smooth-ui w-full rounded-xl px-3.5 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="primary-gradient smooth-ui w-full rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-500/20 hover:opacity-95 disabled:opacity-50"
          >
            {submitting ? 'Updating password...' : 'Save new password'}
          </button>
        </form>
      </div>
    </div>
  );
}
