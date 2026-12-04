import type { AuditLogRepository, MembershipRepository } from '../../domain/repositories';
import { Role } from '../../domain/shared/enums';
import { badRequest, forbidden, lastAdminConflict, notFound } from '../../domain/shared/errors';
import type { PermissionFlag, TrainerUser, UpdateStaffAccessInput } from './trainer-inputs';
import { PERMISSION_FLAGS, isStaffRole, toTrainerUser } from './trainer-inputs';

export { LAST_ADMIN_MESSAGE } from '../../domain/shared/errors';

export class UpdateStaffAccessUseCase {
  constructor(
    private readonly memberships: MembershipRepository,
    private readonly auditLogs: AuditLogRepository,
  ) {}

  async execute(
    tenantId: string,
    actorUserId: string,
    targetUserId: string,
    input: UpdateStaffAccessInput = {},
  ): Promise<TrainerUser> {
    const { role, flags } = validateInput(input);

    const membership = await this.memberships.findByUserAndTenant(targetUserId, tenantId);
    if (!membership || !membership.user || !isStaffRole(membership.role)) throw notFound();

    const roleChanges = role !== undefined && role !== membership.role;
    const changedFlags = PERMISSION_FLAGS.filter((flag) => flags[flag] !== undefined && flags[flag] !== membership[flag]);
    const permissionChanges = changedFlags.length > 0;

    // The last-admin invariant is checked first so a sole admin gets the more specific answer.
    // This is a fast path; the repository re-checks it atomically under a row lock.
    if (roleChanges && membership.role === Role.ADMIN && membership.active && membership.user.active) {
      const activeAdmins = await this.memberships.countActiveAdmins(tenantId);
      if (activeAdmins <= 1) throw lastAdminConflict();
    }

    if (roleChanges && targetUserId === actorUserId) {
      throw forbidden('No puedes cambiar tu propio rol');
    }

    if (!roleChanges && !permissionChanges) return toTrainerUser(membership.user, membership);

    const updated = await this.memberships.updateAccess(targetUserId, tenantId, {
      ...(roleChanges ? { role } : {}),
      ...Object.fromEntries(changedFlags.map((flag) => [flag, flags[flag]])),
    });

    if (roleChanges) {
      await this.auditLogs.create({
        tenantId,
        userId: actorUserId,
        action: 'ROLE_CHANGE',
        entityType: 'UserTenantMembership',
        entityId: membership.id,
        metadata: JSON.stringify({ targetUserId, before: { role: membership.role }, after: { role } }),
      });
    }

    if (permissionChanges) {
      await this.auditLogs.create({
        tenantId,
        userId: actorUserId,
        action: 'PERMISSION_CHANGE',
        entityType: 'UserTenantMembership',
        entityId: membership.id,
        metadata: JSON.stringify({
          targetUserId,
          before: Object.fromEntries(changedFlags.map((flag) => [flag, membership[flag]])),
          after: Object.fromEntries(changedFlags.map((flag) => [flag, flags[flag]])),
        }),
      });
    }

    return toTrainerUser(updated.user ?? membership.user, updated);
  }
}

const FLAG_LABELS: Record<PermissionFlag, string> = {
  canManageClients: 'clientes',
  canManageExercises: 'ejercicios',
  canManageRoutines: 'rutinas',
  canManagePlans: 'planes',
};

function validateInput(input: UpdateStaffAccessInput | null): {
  role?: Role;
  flags: Partial<Record<PermissionFlag, boolean>>;
} {
  const raw = (input ?? {}) as Record<string, unknown>;
  const { role } = raw;

  if (role !== undefined && !isStaffRole(role)) {
    throw badRequest('Rol no válido', ['role']);
  }
  const flags: Partial<Record<PermissionFlag, boolean>> = {};
  for (const flag of PERMISSION_FLAGS) {
    const value = raw[flag];
    if (value === undefined) continue;
    if (typeof value !== 'boolean') {
      throw badRequest(`El permiso de ${FLAG_LABELS[flag]} debe ser verdadero o falso`, [flag]);
    }
    flags[flag] = value;
  }
  if (role === undefined && Object.keys(flags).length === 0) {
    throw badRequest('Indica el rol o los permisos a cambiar');
  }

  return { role: role as Role | undefined, flags };
}
