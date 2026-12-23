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
  name?: string | null;
  role: UserRole;
}

interface RbacUsersModalProps {
  open: boolean;
  currentUserEmail: string;
  users: RbacUserEntry[];
  onClose: () => void;
  onAddUser: (email: string, password: string, role: UserRole, name?: string) => void;
  onUpdateRole: (id: string, role: UserRole) => void;
  onRemoveUser: (id: string) => void;
}

const ROLE_META: Record<
  UserRole,
  { label: string; badgeClass: string }
> = {
  super_admin: {
    label: 'Super Admin',
    badgeClass: 'border-black bg-black text-white',
  },
  admin: {
    label: 'Admin',
    badgeClass: 'border-slate-300 bg-slate-100 text-slate-900',
  },
  employee: {
    label: 'Employee',
    badgeClass: 'border-slate-200 bg-white text-slate-600',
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
  const [newName, setNewName] = useState('');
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
    onAddUser(trimmed, newPassword, newRole, newName.trim() || undefined);
    setNewName('');
    setNewEmail('');
    setNewPassword('');
    setNewRole('employee');
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-300/80 bg-slate-100 text-slate-900 shadow-2xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-300/70 bg-slate-200/60 px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <Crown className="h-4 w-4 text-black" />
            <h2 className="text-sm font-bold text-black">
              Role &amp; User Management (Super Admin)
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="smooth-ui rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-black active:bg-slate-200"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[82dvh] space-y-4 overflow-y-auto p-3.5 text-xs sm:space-y-5 sm:p-5">
          {/* Add User Form */}
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2 sm:p-4 lg:grid-cols-12"
          >
            <div className="space-y-1 lg:col-span-3">
              <label className="block font-semibold text-slate-800">
                Name
              </label>
              <input
                type="text"
                maxLength={120}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-black placeholder-slate-400 focus:border-black focus:outline-none"
              />
            </div>

            <div className="space-y-1 lg:col-span-5">
              <label className="block font-semibold text-slate-800">
                Add User Email
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="employee@company.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-black placeholder-slate-400 focus:border-black focus:outline-none"
              />
            </div>

            <div className="space-y-1 lg:col-span-4">
              <label className="block font-semibold text-slate-800">
                Temporary Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 characters"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-black placeholder-slate-400 focus:border-black focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-1 lg:col-span-8">
              <label className="block font-semibold text-slate-800">
                Role
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-black focus:border-black focus:outline-none"
              >
                <option value="employee">Employee (No Control)</option>
                <option value="admin">Admin (Upload &amp; Embed)</option>
                <option value="super_admin">Super Admin (Full Control)</option>
              </select>
            </div>

            <button
              type="submit"
              className="smooth-ui inline-flex w-full items-center justify-center gap-1.5 self-end rounded-xl bg-black px-3.5 py-2 font-semibold text-white shadow-md hover:bg-slate-800 active:scale-[0.98] active:bg-slate-900 sm:col-span-1 lg:col-span-4"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add User
            </button>
          </form>

          {/* Searchable Users List */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-slate-800">
                Team Members ({filteredUsers.length} / {users.length})
              </div>
              <div className="relative w-full sm:w-auto">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search email or role..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-black placeholder-slate-400 focus:border-black focus:outline-none sm:w-52"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
              {filteredUsers.length === 0 ? (
                <div className="px-4 py-6 text-center text-slate-500">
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
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2">
                        {entry.role === 'super_admin' ? (
                          <Crown className="h-3.5 w-3.5 text-black" />
                        ) : entry.role === 'admin' ? (
                          <ShieldCheck className="h-3.5 w-3.5 text-slate-700" />
                        ) : (
                          <User className="h-3.5 w-3.5 text-slate-400" />
                        )}
                        <span className="font-mono-meta font-medium text-black">
                          {entry.name ? `${entry.name} (${entry.email})` : entry.email}
                        </span>
                        {isSelf && (
                          <span className="rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-black">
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
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-black focus:border-black focus:outline-none disabled:opacity-50"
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
                              className="inline-flex items-center gap-1 rounded-lg bg-black px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-slate-800"
                            >
                              <Check className="h-3 w-3" />
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelRole(entry.id)}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-100 hover:text-black"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => onRemoveUser(entry.id)}
                          className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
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
        </div>
      </div>
    </div>
  );
}
