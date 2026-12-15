
import type { UserRole } from '../api/client';
import type { RbacUserEntry } from '../components/RbacUsersModal';

export const RBAC_USERS_STORAGE_KEY = 'rag_rbac_users_v1';

export const SUPER_ADMIN_EMAIL = (
  import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'superadmin@ragapp.com'
)
  .trim()
  .toLowerCase();

const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || '')
  .trim()
  .toLowerCase();

export function loadRbacUsers(): RbacUserEntry[] {
  try {
    const raw = localStorage.getItem(RBAC_USERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RbacUserEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return ensureSuperAdminEntry(parsed);
      }
    }
  } catch {
    // ignore malformed storage
  }

  const seeded: RbacUserEntry[] = [
    { id: 'rbac-super-admin', email: SUPER_ADMIN_EMAIL, role: 'super_admin' },
  ];
  if (ADMIN_EMAIL && ADMIN_EMAIL !== SUPER_ADMIN_EMAIL) {
    seeded.push({ id: 'rbac-admin', email: ADMIN_EMAIL, role: 'admin' });
  }
  return seeded;
}

export function saveRbacUsers(users: RbacUserEntry[]): void {
  try {
    localStorage.setItem(RBAC_USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // ignore storage errors
  }
}

function ensureSuperAdminEntry(users: RbacUserEntry[]): RbacUserEntry[] {
  const hasSuperAdmin = users.some(
    (u) => u.email.toLowerCase() === SUPER_ADMIN_EMAIL,
  );
  if (hasSuperAdmin) {
    return users.map((u) =>
      u.email.toLowerCase() === SUPER_ADMIN_EMAIL
        ? { ...u, role: 'super_admin' }
        : u,
    );
  }
  return [
    { id: 'rbac-super-admin', email: SUPER_ADMIN_EMAIL, role: 'super_admin' },
    ...users,
  ];
}

/**
 * Resolves the role for an authenticated email from the RBAC roster.
 * Unknown users default to `employee` and are persisted so Super Admin can promote them.
 */
export function resolveRoleForEmail(email: string): UserRole {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return 'employee';

  if (normalized === SUPER_ADMIN_EMAIL) {
    return 'super_admin';
  }

  const users = loadRbacUsers();
  const existing = users.find((u) => u.email.toLowerCase() === normalized);
  if (existing) {
    return existing.role;
  }

  const defaultRole: UserRole =
    ADMIN_EMAIL && normalized === ADMIN_EMAIL ? 'admin' : 'employee';

  saveRbacUsers([
    ...users,
    { id: `rbac-${Date.now()}`, email: normalized, role: defaultRole },
  ]);

  return defaultRole;
}
