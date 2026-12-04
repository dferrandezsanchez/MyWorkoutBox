import { describe, expect, it, vi } from 'vitest';
import {
  CreateExerciseUseCase,
  GetExerciseUseCase,
  ListExercisesUseCase,
  SetExerciseStatusUseCase,
  UpdateExerciseUseCase,
} from './index';
import { Role, Status } from '../../domain/shared/enums';
import { notFound } from '../../domain/shared/errors';
import type { ExerciseRepository, MembershipRepository } from '../../domain/repositories';
import type { Exercise, Membership } from '../../domain/shared/entities';

const exercise: Exercise = {
  id: 'exercise-1',
  tenantId: 'tenant-1',
  name: 'Sentadilla',
  category: 'strength',
  movementPattern: 'squat',
  evaluationType: 'weight_reps',
  improvementDirection: 'higher',
  defaultUnit: 'kg',
  measurementFields: '[]',
  variantGroups: '[]',
  description: null,
  status: Status.ACTIVE,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function memberships(role: Role, flags: Partial<Membership> = {}): MembershipRepository {
  const membership = {
    id: 'm-1', userId: 'user-1', tenantId: 'tenant-1', role, active: true, createdAt: new Date(), updatedAt: new Date(),
    canManageClients: false, canManageExercises: false, canManageRoutines: false, canManagePlans: false, ...flags,
  } as Membership;
  return { findActiveByUserAndTenant: vi.fn(async () => membership) } as unknown as MembershipRepository;
}

function createRepository(overrides: Partial<ExerciseRepository> = {}): ExerciseRepository {
  return {
    list: vi.fn(async () => [exercise]),
    findById: vi.fn(async (_tenantId, id) => (id === exercise.id ? exercise : null)),
    create: vi.fn(),
    update: vi.fn(async (_tenantId, _id, data) => ({ ...exercise, ...data })),
    ...overrides,
  };
}

describe('exercise use cases', () => {
  it('requires the exercises permission to create and update', async () => {
    const repository = createRepository();
    const input = { name: 'Remo', category: 'strength', defaultUnit: 'kg' as const };
    const denied = memberships(Role.TRAINER);
    const allowed = memberships(Role.TRAINER, { canManageExercises: true });
    const otherPermission = memberships(Role.TRAINER, { canManageClients: true, canManageRoutines: true, canManagePlans: true });

    await expect(new CreateExerciseUseCase(repository, denied).execute('tenant-1', input, 'user-1')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(new CreateExerciseUseCase(repository, otherPermission).execute('tenant-1', input, 'user-1')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(new UpdateExerciseUseCase(repository, denied).execute('tenant-1', exercise.id, { name: 'X' }, 'user-1')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();

    await new CreateExerciseUseCase(repository, allowed).execute('tenant-1', input, 'user-1');
    await new UpdateExerciseUseCase(repository, allowed).execute('tenant-1', exercise.id, { name: 'X' }, 'user-1');
    await new CreateExerciseUseCase(repository, memberships(Role.ADMIN)).execute('tenant-1', input, 'user-1');
    expect(repository.create).toHaveBeenCalledTimes(2);
    expect(repository.update).toHaveBeenCalledTimes(1);
  });

  it('lists, gets, updates and changes status', async () => {
    const repository = createRepository();

    await expect(new ListExercisesUseCase(repository).execute('tenant-1', true)).resolves.toEqual([exercise]);
    await expect(new GetExerciseUseCase(repository).execute('tenant-1', exercise.id)).resolves.toEqual(exercise);
    await expect(new UpdateExerciseUseCase(repository, memberships(Role.ADMIN)).execute('tenant-1', exercise.id, { name: 'Peso muerto' }, 'user-1')).resolves.toMatchObject({
      name: 'Peso muerto',
    });
    await expect(new SetExerciseStatusUseCase(repository).execute('tenant-1', exercise.id, Status.INACTIVE)).resolves.toMatchObject({
      status: Status.INACTIVE,
    });
  });

  it('throws not found when exercise does not exist', async () => {
    const repository = createRepository({ findById: vi.fn(async () => null) });

    await expect(new GetExerciseUseCase(repository).execute('tenant-1', 'missing')).rejects.toMatchObject(notFound());
  });
});
