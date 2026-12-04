import { describe, expect, it } from 'vitest';
import { can, canManageRoutines } from './permissions';

describe('can', () => {
  it.each(['clients', 'exercises', 'routines', 'plans'] as const)('is always true for admins (%s)', (permission) => {
    expect(can({ role: 'ADMIN' }, permission)).toBe(true);
  });

  it('follows each explicit flag for trainers', () => {
    const user = { role: 'TRAINER' as const, canManageClients: true, canManagePlans: true };
    expect(can(user, 'clients')).toBe(true);
    expect(can(user, 'plans')).toBe(true);
    expect(can(user, 'exercises')).toBe(false);
    expect(can(user, 'routines')).toBe(false);
    expect(can({ role: 'TRAINER' }, 'clients')).toBe(false);
  });

  it('is false without a user', () => {
    expect(can(null, 'clients')).toBe(false);
    expect(can(undefined, 'plans')).toBe(false);
  });
});

describe('canManageRoutines', () => {
  it('wraps the routines permission', () => {
    expect(canManageRoutines({ role: 'ADMIN' })).toBe(true);
    expect(canManageRoutines({ role: 'TRAINER', canManageRoutines: true })).toBe(true);
    expect(canManageRoutines({ role: 'TRAINER', canManagePlans: true })).toBe(false);
    expect(canManageRoutines(null)).toBe(false);
  });
});
