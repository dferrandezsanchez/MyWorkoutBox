import type { AuthUser } from '@shared/types/auth';

export type Permission = 'clients' | 'exercises' | 'routines' | 'plans';

export const PERMISSION_FLAGS = {
  clients: 'canManageClients',
  exercises: 'canManageExercises',
  routines: 'canManageRoutines',
  plans: 'canManagePlans',
} as const satisfies Record<Permission, keyof AuthUser>;

type PermissionUser = Pick<AuthUser, 'role' | 'canManageClients' | 'canManageExercises' | 'canManageRoutines' | 'canManagePlans'>;

/**
 * Whether the user can create/edit the given kind of resource in the current
 * center. Admins always can; trainers need the explicit permission. The JWT
 * does not carry the flags, so pass the user from `/auth/me` or the login response.
 */
export function can(user: PermissionUser | null | undefined, permission: Permission): boolean {
  if (!user) return false;
  return user.role === 'ADMIN' || Boolean(user[PERMISSION_FLAGS[permission]]);
}

export function canManageRoutines(user: PermissionUser | null | undefined): boolean {
  return can(user, 'routines');
}
