import { describe, expect, it, vi } from 'vitest';
import type {
  AuditLogRepository, ClientRepository, MeasurementRepository, MembershipRepository, TenantRepository,
} from '../../domain/repositories';
import type { Client } from '../../domain/shared/entities';
import { Role } from '../../domain/shared/enums';
import { CreateClientUseCase } from './create-client.use-case';
import { UpdateClientUseCase } from './update-client.use-case';

const NOW = new Date('2026-12-04T10:00:00.000Z');
const client = { id: 'c-1', tenantId: 't1', firstName: 'Ana', lastName: 'Pérez' } as Client;

function memberships(role: Role | null, canManageClients = false): MembershipRepository {
  const found = role
    ? { role, active: true, canManageClients, canManageExercises: false, canManageRoutines: false, canManagePlans: false }
    : null;
  return { findActiveByUserAndTenant: vi.fn(async () => found) } as unknown as MembershipRepository;
}

function setup(member: MembershipRepository) {
  const clients = {
    create: vi.fn(async () => client),
    update: vi.fn(async () => client),
    findById: vi.fn(async () => client),
  } as unknown as ClientRepository;
  const auditLogs: AuditLogRepository = { create: vi.fn(async () => undefined) };
  const create = new CreateClientUseCase(clients, auditLogs, {} as MeasurementRepository, {} as TenantRepository, member, { now: () => NOW });
  const update = new UpdateClientUseCase(clients, auditLogs, member);
  return { clients, auditLogs, create, update };
}

const input = { firstName: 'Ana', lastName: 'Pérez', birthDate: '1990-01-01' };

describe('client use cases permissions', () => {
  it.each([
    ['admin', Role.ADMIN, false],
    ['trainer with the clients permission', Role.TRAINER, true],
  ])('lets %s create and update clients', async (_label, role, flag) => {
    const { clients, auditLogs, create, update } = setup(memberships(role, flag));
    await create.execute('t1', input, 'u1');
    await update.execute('t1', 'c-1', { firstName: 'Anna' }, 'u1');
    expect(clients.create).toHaveBeenCalledTimes(1);
    expect(clients.update).toHaveBeenCalledTimes(1);
    expect(auditLogs.create).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a trainer without the permission', memberships(Role.TRAINER, false)],
    ['a user without membership', memberships(null)],
  ])('rejects %s with 403 and writes nothing', async (_label, member) => {
    const { clients, auditLogs, create, update } = setup(member);
    await expect(create.execute('t1', input, 'u1')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(update.execute('t1', 'c-1', { firstName: 'Anna' }, 'u1')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(clients.create).not.toHaveBeenCalled();
    expect(clients.update).not.toHaveBeenCalled();
    expect(auditLogs.create).not.toHaveBeenCalled();
  });
});
