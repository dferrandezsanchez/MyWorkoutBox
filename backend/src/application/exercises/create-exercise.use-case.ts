import type { Exercise } from '../../domain/shared/entities';
import type { ExerciseRepository, MembershipRepository } from '../../domain/repositories';
import { requirePermission } from '../auth/permissions';
import type { CreateExerciseInput } from './exercise-inputs';
import { normalizeCreateExerciseData } from './exercise-inputs';

export class CreateExerciseUseCase {
  constructor(
    private readonly exercises: ExerciseRepository,
    private readonly memberships: MembershipRepository,
  ) {}

  async execute(tenantId: string, data: CreateExerciseInput, actorUserId: string): Promise<Exercise> {
    await requirePermission(this.memberships, tenantId, actorUserId, 'exercises');
    return this.exercises.create(tenantId, normalizeCreateExerciseData(data));
  }
}
