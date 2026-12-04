import { describe, expect, it, vi } from 'vitest';
import type {
  AuditLogRepository,
  ExerciseRepository,
  MembershipRepository,
  RoutineTemplateRepository,
  TrainingSessionRepository,
} from '../../domain/repositories';
import type { Exercise, Membership, PerformanceRecord, TrainingSessionDetail } from '../../domain/shared/entities';
import { Role, Status, TrainingSessionStatus } from '../../domain/shared/enums';
import { CreateRoutineTemplateFromSessionUseCase } from './create-routine-template-from-session.use-case';

const NOW = new Date('2026-11-20T10:00:00.000Z');
const TENANT = 'tenant-1';

function exercise(id: string, status = Status.ACTIVE): Exercise {
  return { id, tenantId: TENANT, name: `Ejercicio ${id}`, status } as Exercise;
}

function series(reps: Array<number | null>): PerformanceRecord[] {
  return reps.map((repetitions, index) => ({ id: `r-${index}`, repetitions, seriesNumber: index + 1 }) as PerformanceRecord);
}

function item(id: string, position: number, reps: Array<number | null>, status = Status.ACTIVE) {
  return { id: `i-${id}`, sessionId: 's-1', exerciseId: id, position, createdAt: NOW, exercise: exercise(id, status), series: series(reps) };
}

function setup({
  role = Role.ADMIN as Role,
  canManageRoutines = false,
  session = {} as Partial<TrainingSessionDetail>,
  found = true,
} = {}) {
  const detail = {
    id: 's-1', tenantId: TENANT, status: TrainingSessionStatus.COMPLETED,
    exercises: [item('ex-2', 2, [10, 10, 8]), item('ex-1', 1, [12, 12, 12, 12]), item('ex-old', 3, [5], Status.INACTIVE), item('ex-1', 4, [])],
    ...session,
  } as TrainingSessionDetail;
  const memberships = {
    findActiveByUserAndTenant: vi.fn(async () => ({ role, canManageRoutines, active: true }) as Membership),
  } as unknown as MembershipRepository;
  const sessions = {
    findDetail: vi.fn(async (tenantId: string) => (found && tenantId === TENANT ? detail : null)),
  } as unknown as TrainingSessionRepository;
  const exercises = { list: vi.fn(async () => [exercise('ex-1'), exercise('ex-2'), exercise('ex-old', Status.INACTIVE)]) } as unknown as ExerciseRepository;
  const templates = {
    create: vi.fn(async (data) => ({ id: 'tpl-new', name: data.name, exercises: data.exercises })),
  } as unknown as RoutineTemplateRepository;
  const auditLogs: AuditLogRepository = { create: vi.fn(async () => undefined) };
  return { templates, auditLogs, useCase: new CreateRoutineTemplateFromSessionUseCase(templates, sessions, exercises, memberships, auditLogs) };
}

describe('CreateRoutineTemplateFromSessionUseCase', () => {
  it('copies active exercises in order without duplicates and preloads targets', async () => {
    const { useCase, templates, auditLogs } = setup();
    await useCase.execute(TENANT, 'user-1', { sessionId: 's-1', name: ' Mi rutina ' });
    expect(templates.create).toHaveBeenCalledWith({
      name: 'Mi rutina',
      notes: null,
      tenantId: TENANT,
      createdById: 'user-1',
      exercises: [
        { exerciseId: 'ex-1', targetSets: 4, targetReps: '12', notes: null },
        { exerciseId: 'ex-2', targetSets: 3, targetReps: '10', notes: null },
      ],
    });
    expect(auditLogs.create).toHaveBeenCalledWith(expect.objectContaining({ action: 'CREATE', entityType: 'RoutineTemplate', entityId: 'tpl-new' }));
  });

  it('allows a trainer with canManageRoutines and rejects one without it', async () => {
    await expect(setup({ role: Role.TRAINER, canManageRoutines: true }).useCase.execute(TENANT, 'u', { sessionId: 's-1', name: 'A' })).resolves.toBeDefined();
    const denied = setup({ role: Role.TRAINER });
    await expect(denied.useCase.execute(TENANT, 'u', { sessionId: 's-1', name: 'A' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(denied.templates.create).not.toHaveBeenCalled();
  });

  it('rejects a session that is not completed', async () => {
    const { useCase } = setup({ session: { status: TrainingSessionStatus.ACTIVE } });
    await expect(useCase.execute(TENANT, 'u', { sessionId: 's-1', name: 'A' })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('returns 404 for a session of another tenant or a missing one', async () => {
    await expect(setup().useCase.execute('tenant-2', 'u', { sessionId: 's-1', name: 'A' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(setup({ found: false }).useCase.execute(TENANT, 'u', { sessionId: 'x', name: 'A' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('validates the name', async () => {
    const { useCase, templates } = setup();
    await expect(useCase.execute(TENANT, 'u', { sessionId: 's-1', name: '  ' })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await expect(useCase.execute(TENANT, 'u', { sessionId: 's-1', name: 'x'.repeat(192) })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    expect(templates.create).not.toHaveBeenCalled();
  });

  it('rejects when no active exercise remains', async () => {
    const { useCase } = setup({ session: { exercises: [item('ex-old', 1, [5], Status.INACTIVE)] } });
    await expect(useCase.execute(TENANT, 'u', { sessionId: 's-1', name: 'A' })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });
});
