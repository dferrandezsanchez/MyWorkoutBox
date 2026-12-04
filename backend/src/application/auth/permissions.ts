import type { MembershipRepository } from '../../domain/repositories';
import type { Membership } from '../../domain/shared/entities';
import { Role } from '../../domain/shared/enums';
import { forbidden } from '../../domain/shared/errors';

export type Permission = 'clients' | 'exercises' | 'routines' | 'plans';

export const PERMISSION_REQUIRED_MESSAGES: Record<Permission, string> = {
  clients: 'No tienes permiso para gestionar clientes',
  exercises: 'No tienes permiso para gestionar ejercicios',
  routines: 'No tienes permiso para gestionar rutinas',
  plans: 'No tienes permiso para gestionar planes',
};

type PermissionMembership = Pick<
  Membership,
  'role' | 'active' | 'canManageClients' | 'canManageExercises' | 'canManageRoutines' | 'canManagePlans'
>;

const FLAG_BY_PERMISSION = {
  clients: 'canManageClients',
  exercises: 'canManageExercises',
  routines: 'canManageRoutines',
  plans: 'canManagePlans',
} as const;

/** ADMIN always has every permission; a TRAINER only with the explicit flag. Requires an active membership. */
export function hasPermission(membership: PermissionMembership | null | undefined, permission: Permission): boolean {
  if (!membership?.active) return false;
  if (membership.role === Role.ADMIN) return true;
  return membership.role === Role.TRAINER && Boolean(membership[FLAG_BY_PERMISSION[permission]]);
}

/** Ensures the user has an active membership in the tenant with the permission. Throws 403 otherwise. */
export async function requirePermission(
  memberships: MembershipRepository,
  tenantId: string,
  userId: string,
  permission: Permission,
): Promise<Membership> {
  const membership = await memberships.findActiveByUserAndTenant(userId, tenantId);
  if (!membership || !hasPermission(membership, permission)) throw forbidden(PERMISSION_REQUIRED_MESSAGES[permission]);
  return membership;
}
