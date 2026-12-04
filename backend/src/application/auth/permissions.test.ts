import { describe, expect, it, vi } from 'vitest';
import type { MembershipRepository } from '../../domain/repositories';
import { Role } from '../../domain/shared/enums';
import { PERMISSION_REQUIRED_MESSAGES, hasPermission, requirePermission } from './permissions';
import type { Permission } from './permissions';

const FLAGS = {
  clients: 'canManageClients',
  exercises: 'canManageExercises',
  routines: 'canManageRoutines',
  plans: 'canManagePlans',
} as const;
const PERMISSIONS = Object.keys(FLAGS) as Permission[];

function membership(role: Role, flags: Partial<Record<(typeof FLAGS)[Permission], boolean>> = {}, active = true) {
  return {
    id: 'm-1', userId: 'user-1', tenantId: 'tenant-1', role, active, createdAt: new Date(), updatedAt: new Date(),
    canManageClients: false, canManageExercises: false, canManageRoutines: false, canManagePlans: false, ...flags,
  };
}

describe('hasPermission', () => {
  it('always grants every permission to an active admin', () => {
    for (const permission of PERMISSIONS) expect(hasPermission(membership(Role.ADMIN), permission)).toBe(true);
  });

  it('grants a trainer only the permissions it has flagged', () => {
    for (const permission of PERMISSIONS) {
      const trainer = membership(Role.TRAINER, { [FLAGS[permission]]: true });
      for (const other of PERMISSIONS) expect(hasPermission(trainer, other)).toBe(other === permission);
    }
    for (const permission of PERMISSIONS) expect(hasPermission(membership(Role.TRAINER), permission)).toBe(false);
  });

  it('denies inactive or missing memberships and unknown roles', () => {
    expect(hasPermission(membership(Role.ADMIN, {}, false), 'clients')).toBe(false);
    expect(hasPermission(membership(Role.TRAINER, { canManageClients: true }, false), 'clients')).toBe(false);
    expect(hasPermission(null, 'clients')).toBe(false);
    expect(hasPermission(undefined, 'plans')).toBe(false);
    expect(hasPermission(membership('CLIENT' as Role, { canManageClients: true }), 'clients')).toBe(false);
  });
});

describe('requirePermission', () => {
  const repo = (found: ReturnType<typeof membership> | null) =>
    ({ findActiveByUserAndTenant: vi.fn(async () => found) }) as unknown as MembershipRepository;

  it('returns the membership when allowed', async () => {
    const memberships = repo(membership(Role.TRAINER, { canManagePlans: true }));
    await expect(requirePermission(memberships, 'tenant-1', 'user-1', 'plans')).resolves.toMatchObject({ role: Role.TRAINER });
    expect(memberships.findActiveByUserAndTenant).toHaveBeenCalledWith('user-1', 'tenant-1');
  });

  it('throws a 403 with a clear message when not allowed or without membership', async () => {
    for (const permission of PERMISSIONS) {
      await expect(requirePermission(repo(membership(Role.TRAINER)), 't', 'u', permission))
        .rejects.toMatchObject({ code: 'FORBIDDEN', message: PERMISSION_REQUIRED_MESSAGES[permission] });
      await expect(requirePermission(repo(null), 't', 'u', permission)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    }
  });
});
