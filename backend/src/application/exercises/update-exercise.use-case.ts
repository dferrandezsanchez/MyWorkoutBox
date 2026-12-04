import type { Exercise } from '../../domain/shared/entities';
import type { ExerciseRepository, MembershipRepository } from '../../domain/repositories';
import { Role } from '../../domain/shared/enums';
import { requirePermission } from '../auth/permissions';
import type { UpdateExerciseInput } from './exercise-inputs';
import { normalizeUpdateExerciseData } from './exercise-inputs';
import { GetExerciseUseCase } from './get-exercise.use-case';

export class UpdateExerciseUseCase {
  private readonly getExercise: GetExerciseUseCase;

  constructor(
    private readonly exercises: ExerciseRepository,
    private readonly memberships: MembershipRepository,
  ) {
    this.getExercise = new GetExerciseUseCase(exercises);
  }

  async execute(tenantId: string, id: string, data: UpdateExerciseInput, actorUserId: string): Promise<Exercise> {
    const actor = await requirePermission(this.memberships, tenantId, actorUserId, 'exercises');
    // Activating/deactivating an exercise stays an admin-only decision.
    if (actor.role !== Role.ADMIN) data = { ...data, status: undefined };
    await this.getExercise.execute(tenantId, id);
    return this.exercises.update(tenantId, id, normalizeUpdateExerciseData(data));
  }
}
