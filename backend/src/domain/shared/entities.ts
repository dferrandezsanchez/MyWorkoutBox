import type {
  EvaluationType,
  ExerciseCategory,
  ImprovementDirection,
  MovementPattern,
  PerformanceUnit,
  Role,
  Status,
  TrainingSessionStatus,
} from './enums';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  active: boolean;
}

export interface Tenant {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  appName: string;
  shortName: string;
  mark: string;
  claim: string;
  description: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  measurementsEnabled: boolean;
  active: boolean;
}

export interface Membership {
  id: string;
  userId: string;
  tenantId: string;
  role: Role;
  /** Explicit permissions for TRAINER memberships. ADMIN always has all of them. */
  canManageClients: boolean;
  canManageExercises: boolean;
  /** Routine templates. */
  canManageRoutines: boolean;
  /** Routine programs and client routine plans. */
  canManagePlans: boolean;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
  tenant?: Tenant & { organization?: Organization };
  user?: User;
}

export interface Client {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  birthDate: Date;
  height: number | null;
  weight: number | null;
  bodyFatPercentage: number | null;
  notes: string | null;
  goal: string | null;
  goalDate: Date | null;
  status: Status;
  anonymizedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Exercise {
  id: string;
  tenantId: string;
  name: string;
  category: ExerciseCategory | string;
  movementPattern: MovementPattern | string;
  evaluationType: EvaluationType | string;
  improvementDirection: ImprovementDirection | string;
  defaultUnit: PerformanceUnit | string;
  measurementFields: string;
  variantGroups: string;
  description: string | null;
  muscleGroup: string | null;
  /** Slug of the library exercise this one was created from, if any. */
  libraryKey: string | null;
  status: Status;
  createdAt: Date;
  updatedAt: Date;
}

export interface PerformanceRecord {
  id: string;
  tenantId: string;
  clientId: string;
  exerciseId: string;
  trainerId: string;
  value: string;
  unit: PerformanceUnit | string;
  weight: number | null;
  repetitions: number | null;
  duration: number | null;
  distance: number | null;
  date: Date;
  notes: string | null;
  variantValues: string | null;
  sessionExerciseId: string | null;
  seriesNumber: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TrainingSession {
  id: string;
  tenantId: string;
  clientId: string;
  trainerId: string;
  status: TrainingSessionStatus;
  startedAt: Date;
  completedAt: Date | null;
  notes: string | null;
  /** Template the session was started from, if any. */
  routineTemplateId: string | null;
  /** Client plan the session was started from (mode "plan"), if any. */
  routinePlanId: string | null;
  /** 1-based plan position the session covered; used to advance the plan on completion. */
  routinePlanPosition: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TrainingSessionExercise {
  id: string;
  sessionId: string;
  exerciseId: string;
  position: number;
  createdAt: Date;
}

export interface TrainingSessionDetail extends TrainingSession {
  client: Client;
  trainerName: string;
  exercises: Array<TrainingSessionExercise & {
    exercise: Exercise;
    series: PerformanceRecordWithTrainerName[];
  }>;
}

export interface PerformanceRecordWithTrainerName extends PerformanceRecord {
  trainerName: string;
}

export interface AuditLog {
  tenantId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: string;
}

export interface ClientMeasurement {
  id: string;
  tenantId: string;
  clientId: string;
  measuredAt: Date;
  weight: number | null;
  bodyFatPercentage: number | null;
  muscleMass: number | null;
  notes: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoutineTemplateExercise {
  id: string;
  templateId: string;
  exerciseId: string;
  /** 1-based order inside the template. */
  position: number;
  targetSets: number | null;
  targetReps: string | null;
  notes: string | null;
  createdAt: Date;
  exercise?: Exercise;
}

export interface RoutineTemplate {
  id: string;
  tenantId: string;
  name: string;
  notes: string | null;
  status: Status;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  exercises: RoutineTemplateExercise[];
}

export interface ClientRoutinePlanItem {
  id: string;
  planId: string;
  templateId: string;
  /** 1-based order inside the plan (A=1, B=2, ...). */
  position: number;
  template?: RoutineTemplate;
}

export interface ClientRoutinePlan {
  id: string;
  tenantId: string;
  clientId: string;
  name: string;
  active: boolean;
  /** 1-based position of the routine suggested for the next session. */
  nextPosition: number;
  /** Program the plan follows live; its items then come from the program. Null for custom plans. */
  programId: string | null;
  program?: { id: string; name: string; status: Status } | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  items: ClientRoutinePlanItem[];
}

export interface RoutineProgramItem {
  id: string;
  programId: string;
  templateId: string;
  /** 1-based order (A=1, B=2, ...). */
  position: number;
  template?: RoutineTemplate;
}

/** Reusable sequence of routine templates that many clients can follow. */
export interface RoutineProgram {
  id: string;
  tenantId: string;
  name: string;
  notes: string | null;
  status: Status;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  items: RoutineProgramItem[];
  /** Active client plans following this program. */
  activeClientCount: number;
}
