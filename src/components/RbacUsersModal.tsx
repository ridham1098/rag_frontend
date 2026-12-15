import { useState, type FormEvent } from 'react';
import {
  Check,
  Crown,
  Search,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { UserRole } from '../api/client';

export interface RbacUserEntry {
  id: string;
  email: string;
  role: UserRole;
}

interface RbacUsersModalProps {
  open: boolean;
  currentUserEmail: string;
  users: RbacUserEntry[];
  onClose: () => void;
  onAddUser: (email: string, password: string, role: UserRole) => void;
  onUpdateRole: (id: string, role: UserRole) => void;
  onRemoveUser: (id: string) => void;
}

const ROLE_META: Record<
  UserRole,
  { label: string; badgeClass: string }
> = {
  super_admin: {
    label: 'Super Admin',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  },
  admin: {
    label: 'Admin',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  },
  employee: {
    label: 'Employee',
    badgeClass: 'border-[var(--glass-border-strong)] bg-white/5 text-[var(--text-secondary)]',
  },
};

export function RbacUsersModal({
  open,
  currentUserEmail,
  users,
  onClose,
  onAddUser,
  onUpdateRole,
  onRemoveUser,
}: RbacUsersModalProps) {
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('employee');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftRoles, setDraftRoles] = useState<Record<string, UserRole>>({});

  if (!open) return null;

  const filteredUsers = users.filter((entry) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.email.toLowerCase().includes(q) ||
      ROLE_META[entry.role].label.toLowerCase().includes(q)
    );
  });

  const handleClose = () => {
    setDraftRoles({});
    setSearchQuery('');
    onClose();
  };

  const handleDraftRoleChange = (
    id: string,
    selectedRole: UserRole,
    currentRole: UserRole,
  ) => {
    setDraftRoles((prev) => {
      if (selectedRole === currentRole) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: selectedRole };
    });
  };

  const handleConfirmRole = (id: string) => {
    const pendingRole = draftRoles[id];
    if (!pendingRole) return;
    onUpdateRole(id, pendingRole);
    setDraftRoles((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleCancelRole = (id: string) => {
    setDraftRoles((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || newPassword.length < 8) return;
    onAddUser(trimmed, newPassword, newRole);
    setNewEmail('');
    setNewPassword('');
    setNewRole('employee');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="glass-surface-strong w-full max-w-2xl overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Crown className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Role &amp; User Management (Super Admin)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="smooth-ui rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[78vh] space-y-5 overflow-y-auto p-5 text-xs">
          {/* Add User Form */}
          <form
            onSubmit={handleSubmit}
            className="glass-surface flex flex-wrap items-end gap-2.5 rounded-2xl p-4"
          >
            <div className="min-w-[180px] flex-1 space-y-1">
              <label className="block font-semibold text-[var(--text-secondary)]">
                Add User Email
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="employee@company.com"
                className="glass-surface w-full rounded-xl px-3 py-2 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none"
              />
            </div>

            <div className="min-w-[150px] flex-1 space-y-1">
              <label className="block font-semibold text-[var(--text-secondary)]">
                Temporary Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="glass-surface w-full rounded-xl px-3 py-2 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-[var(--text-secondary)]">
                Role
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="glass-surface rounded-xl px-2.5 py-2 text-[var(--text-primary)] focus:border-orange-500/60 focus:outline-none"
              >
                <option value="employee">Employee (No Control)</option>
                <option value="admin">Admin (Upload &amp; Embed)</option>
                <option value="super_admin">Super Admin (Full Control)</option>
              </select>
            </div>

            <button
              type="submit"
              className="primary-gradient smooth-ui inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold text-white shadow-md shadow-orange-500/20 hover:opacity-95"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add User
            </button>
          </form>

          {/* Searchable Users List */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-[var(--text-secondary)]">
                Team Members ({filteredUsers.length} / {users.length})
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search email or role..."
                  className="glass-surface rounded-xl py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-orange-500/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="glass-surface divide-y divide-[var(--glass-border)] rounded-2xl">
              {filteredUsers.length === 0 ? (
                <div className="px-4 py-6 text-center text-[var(--text-muted)]">
                  No matching team members.
                </div>
              ) : (
                filteredUsers.map((entry) => {
                  const isSelf =
                    entry.email.toLowerCase() ===
                    currentUserEmail.toLowerCase();
                  const meta = ROLE_META[entry.role];
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        {entry.role === 'super_admin' ? (
                          <Crown className="h-3.5 w-3.5 text-amber-400" />
                        ) : entry.role === 'admin' ? (
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        )}
                        <span className="font-mono-meta font-medium text-[var(--text-primary)]">
                          {entry.email}
                        </span>
                        {isSelf && (
                          <span className="rounded-md bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-orange-300">
                            You
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <select
                          value={draftRoles[entry.id] ?? entry.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            handleDraftRoleChange(
                              entry.id,
                              e.target.value as UserRole,
                              entry.role,
                            )
                          }
                          className="glass-surface rounded-lg px-2 py-1 text-[var(--text-primary)] focus:outline-none disabled:opacity-50"
                        >
                          <option value="employee">Employee</option>
                          <option value="admin">Admin</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                        {draftRoles[entry.id] && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleConfirmRole(entry.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-500"
                            >
                              <Check className="h-3 w-3" />
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelRole(entry.id)}
                              className="glass-surface rounded-lg px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => onRemoveUser(entry.id)}
                          className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-rose-500/15 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
                          title={
                            isSelf ? 'Cannot remove active user' : 'Remove user'
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Permissions Matrix */}
          <div className="space-y-2">
            <div className="font-semibold text-[var(--text-secondary)]">
              RBAC Permissions Matrix
            </div>
            <div className="glass-surface overflow-hidden rounded-2xl">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-[var(--glass-border)] bg-white/5 text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-3 py-2">Capability</th>
                    <th className="px-3 py-2 text-amber-300">Super Admin</th>
                    <th className="px-3 py-2 text-emerald-300">Admin</th>
                    <th className="px-3 py-2 text-[var(--text-secondary)]">
                      Employee
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--glass-border)] text-[var(--text-muted)]">
                  <tr>
                    <td className="px-3 py-2 text-[var(--text-primary)]">
                      Chat &amp; Search Documents
                    </td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-[var(--text-primary)]">
                      Upload &amp; Embed Documents
                    </td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                    <td className="px-3 py-2 text-rose-400">No</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-[var(--text-primary)]">
                      Delete Documents
                    </td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                    <td className="px-3 py-2 text-rose-400">No</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-[var(--text-primary)]">
                      Manage Users &amp; Roles
                    </td>
                    <td className="px-3 py-2 text-emerald-400">Yes</td>
                    <td className="px-3 py-2 text-rose-400">No</td>
                    <td className="px-3 py-2 text-rose-400">No</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
