import type {
  AuditLogRepository,
  ExerciseRepository,
  MembershipRepository,
  RoutineTemplateRepository,
  TrainingSessionRepository,
} from '../../domain/repositories';
import type { PerformanceRecord, RoutineTemplate } from '../../domain/shared/entities';
import { Status, TrainingSessionStatus } from '../../domain/shared/enums';
import { badRequest, notFound } from '../../domain/shared/errors';
import { requirePermission } from '../auth/permissions';
import { ROUTINE_TARGET_SETS_MAX, normalizeRoutineTemplateInput } from './routine-dtos';
import { assertTemplateExercisesAvailable } from './routine-rules';

export interface RoutineTemplateFromSessionInputDto {
  sessionId?: unknown;
  name?: unknown;
}

/** Most repeated repetitions among the series (ties keep the earliest one), same criterion as the session summary. */
function dominantRepetitions(series: PerformanceRecord[]): number | null {
  const counts = new Map<number, number>();
  for (const record of series) {
    if (record.repetitions != null) counts.set(record.repetitions, (counts.get(record.repetitions) ?? 0) + 1);
  }
  let best: number | null = null;
  let bestCount = 0;
  for (const [reps, count] of counts) {
    if (count > bestCount) { best = reps; bestCount = count; }
  }
  return best;
}

/** Creates a routine template from the exercises of a completed session, preloading targets from its series. */
export class CreateRoutineTemplateFromSessionUseCase {
  constructor(
    private readonly templates: RoutineTemplateRepository,
    private readonly sessions: TrainingSessionRepository,
    private readonly exercises: ExerciseRepository,
    private readonly memberships: MembershipRepository,
    private readonly auditLogs: AuditLogRepository,
  ) {}

  async execute(tenantId: string, actorUserId: string, input: RoutineTemplateFromSessionInputDto): Promise<RoutineTemplate> {
    await requirePermission(this.memberships, tenantId, actorUserId, 'routines');
    const sessionId = typeof input?.sessionId === 'string' ? input.sessionId.trim() : '';
    if (!sessionId) throw badRequest('La sesión es obligatoria', ['sessionId']);
    const session = await this.sessions.findDetail(tenantId, sessionId);
    if (!session) throw notFound('Sesión no encontrada');
    if (session.status !== TrainingSessionStatus.COMPLETED) {
      throw badRequest('Solo se puede guardar como rutina una sesión finalizada', ['sessionId']);
    }

    const seen = new Set<string>();
    const exercises = [...session.exercises]
      .sort((a, b) => a.position - b.position)
      .filter((item) => {
        if (item.exercise.status !== Status.ACTIVE || seen.has(item.exerciseId)) return false;
        seen.add(item.exerciseId);
        return true;
      })
      .map((item) => {
        const reps = dominantRepetitions(item.series);
        return {
          exerciseId: item.exerciseId,
          targetSets: item.series.length > 0 ? Math.min(item.series.length, ROUTINE_TARGET_SETS_MAX) : null,
          targetReps: reps != null ? String(reps) : null,
        };
      });

    const data = normalizeRoutineTemplateInput({ name: input.name, exercises });
    await assertTemplateExercisesAvailable(this.exercises, tenantId, data);
    const template = await this.templates.create({ ...data, tenantId, createdById: actorUserId });
    await this.auditLogs.create({
      tenantId,
      userId: actorUserId,
      action: 'CREATE',
      entityType: 'RoutineTemplate',
      entityId: template.id,
      metadata: JSON.stringify({ exercises: template.exercises.length, sessionId }),
    });
    return template;
  }
}
