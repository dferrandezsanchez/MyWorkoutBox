import type { Role } from '@shared/types/auth';

// Re-export LoginResponse and AuthUser for convenience
export type { LoginResponse, AuthUser } from '@shared/types/auth';

// Performance units
export type PerformanceUnit =
  | 'kg'
  | 'repetitions'
  | 'seconds'
  | 'minutes'
  | 'meters'
  | 'calories'
  | 'text';

export type ExerciseCategory =
  | 'strength'
  | 'functional'
  | 'core'
  | 'endurance'
  | 'mobility'
  | 'technique';

export type MovementPattern =
  | 'push'
  | 'pull'
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'core'
  | 'locomotion'
  | 'carry'
  | 'olympic'
  | 'gymnastic'
  | 'conditioning'
  | 'mobility'
  | 'general';

export type EvaluationType =
  | 'repetitions'
  | 'weight_reps'
  | 'max_time'
  | 'distance'
  | 'time_to_complete'
  | 'amrap'
  | 'rounds_reps'
  | 'qualitative';

export type ImprovementDirection = 'higher' | 'lower' | 'qualitative';

export interface MeasurementField {
  key: 'value' | 'weight' | 'repetitions' | 'duration' | 'distance';
  label: string;
  unit?: PerformanceUnit;
  required: boolean;
  primary?: boolean;
}

export interface VariantGroup {
  key: string;
  label: string;
  options: string[];
  required: boolean;
}

// Client
export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;           // ISO 8601
  height?: number;             // cm
  weight?: number;             // kg
  bodyFatPercentage?: number;
  notes?: string;
  goal?: string | null;
  goalDate?: string | null;     // ISO 8601
  status: 'ACTIVE' | 'INACTIVE';
  anonymizedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

// Exercise
export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory | string;
  movementPattern: MovementPattern | string;
  evaluationType: EvaluationType | string;
  improvementDirection: ImprovementDirection | string;
  defaultUnit: PerformanceUnit;
  measurementFields: string;
  variantGroups: string;
  description?: string;
  muscleGroup?: string | null;
  libraryKey?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

// Trainer user managed by ADMIN
export interface Trainer {
  id: string;
  name: string;
  email: string;
  role: 'TRAINER' | 'ADMIN';
  /** Explicit permissions (ADMIN always can). */
  canManageClients?: boolean;
  canManageExercises?: boolean;
  canManageRoutines?: boolean;
  canManagePlans?: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** PATCH /trainers/:id/access */
export interface UpdateStaffAccessData {
  role?: 'TRAINER' | 'ADMIN';
  canManageClients?: boolean;
  canManageExercises?: boolean;
  canManageRoutines?: boolean;
  canManagePlans?: boolean;
}

// Performance record (with trainerName resolved via JOIN)
export interface PerformanceRecord {
  id: string;
  clientId: string;
  exerciseId: string;
  trainerId: string;
  trainerName: string;
  value: number | string;
  unit: PerformanceUnit;
  weight?: number;
  repetitions?: number;
  duration?: number;
  distance?: number;
  date: string;               // ISO 8601
  notes?: string;
  variantValues?: string | null;
  sessionExerciseId?: string | null;
  seriesNumber?: number | null;
  createdAt: string;
  updatedAt: string;
}

// Current mark per exercise (for client profile)
export interface CurrentMark {
  exerciseId: string;
  exerciseName: string;
  exercise: Exercise;
  record: PerformanceRecord | null;
  bestRecord: PerformanceRecord | null;
  recentRecords: PerformanceRecord[];
}

export interface TrainingSessionExercise {
  id: string;
  sessionId: string;
  exerciseId: string;
  position: number;
  createdAt: string;
  exercise: Exercise;
  series: PerformanceRecord[];
  /** Series from the client's last completed session with this exercise (for prefill). */
  previousSeries?: PerformanceRecord[];
}

export interface TrainingSession {
  id: string;
  tenantId: string;
  clientId: string;
  trainerId: string;
  trainerName: string;
  status: 'ACTIVE' | 'COMPLETED';
  startedAt: string;
  completedAt?: string | null;
  notes?: string | null;
  routineTemplateId?: string | null;
  routinePlanId?: string | null;
  routinePlanPosition?: number | null;
  createdAt: string;
  updatedAt: string;
  client: Client;
  exercises: TrainingSessionExercise[];
}

// Routine templates (GET/POST /routines, GET/PUT /routines/:id, PATCH /routines/:id/status)
export interface RoutineTemplateExercise {
  id: string;
  templateId: string;
  exerciseId: string;
  position: number;
  targetSets: number | null;
  targetReps: string | null;
  notes: string | null;
  exercise: Exercise;
}

export interface RoutineTemplate {
  id: string;
  tenantId: string;
  name: string;
  notes: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdById: string;
  createdAt: string;
  updatedAt: string;
  exercises: RoutineTemplateExercise[];
}

export interface RoutineTemplateExerciseInput {
  exerciseId: string;
  targetSets?: number | null;
  targetReps?: string | null;
  notes?: string | null;
}

export interface RoutineTemplateInput {
  name: string;
  notes?: string | null;
  exercises: RoutineTemplateExerciseInput[];
}

// Client routine plan A->B->C (GET/PUT/DELETE /clients/:id/routine-plan)
export interface ClientRoutinePlanItem {
  id: string;
  planId: string;
  templateId: string;
  position: number;
  template: RoutineTemplate;
}

export interface ClientRoutinePlan {
  id: string;
  clientId: string;
  name: string;
  active: boolean;
  /** 1-based position suggested for the next session. */
  nextPosition: number;
  /** Program the plan follows live (items then mirror the program). Null for custom plans. */
  programId?: string | null;
  program?: { id: string; name: string; status: 'ACTIVE' | 'INACTIVE' } | null;
  createdAt: string;
  updatedAt: string;
  items: ClientRoutinePlanItem[];
}

/** PUT /clients/:id/routine-plan: either follow a program, or a custom sequence of templates. */
export type ClientRoutinePlanInput =
  | { programId: string; nextPosition?: number }
  | { name: string; templateIds: string[]; nextPosition?: number };

// Routine programs (GET/POST /routine-programs, GET/PUT /routine-programs/:id, PATCH /routine-programs/:id/status)
export interface RoutineProgramItem {
  id: string;
  programId: string;
  templateId: string;
  position: number;
  template: RoutineTemplate;
}

export interface RoutineProgram {
  id: string;
  tenantId: string;
  name: string;
  notes: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdById: string;
  createdAt: string;
  updatedAt: string;
  items: RoutineProgramItem[];
  /** Active clients following this program. */
  activeClientCount: number;
}

export interface RoutineProgramInput {
  name: string;
  notes?: string | null;
  templateIds: string[];
}

// GET /clients/:id/session-options
export interface SessionStartOptions {
  plan: ClientRoutinePlan | null;
  /** Routine that corresponds next in the client's plan, if any. */
  nextRoutine: { position: number; template: RoutineTemplate } | null;
  templates: RoutineTemplate[];
}

// POST /training-sessions
export type StartSessionMode = 'free' | 'plan' | 'template' | 'repeat';
export interface StartSessionData {
  clientId: string;
  mode?: StartSessionMode;
  templateId?: string;
  /** Required when mode is 'repeat': a completed session whose exercises are copied. */
  sourceSessionId?: string;
}

// Export data for GDPR portability
export interface ClientExport {
  client: Client;
  performances: PerformanceRecord[];
  trainingSessions: TrainingSession[];
}

// ── Mutation input types ──────────────────────────────────────────────────────

export interface CreateClientData {
  firstName: string;
  lastName: string;
  birthDate: string;           // ISO 8601
  height?: number;
  weight?: number;
  bodyFatPercentage?: number;
  notes?: string;
  goal?: string | null;
  goalDate?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
  initialMeasurement?: MeasurementInput;
}

export interface UpdateClientData {
  firstName?: string;
  lastName?: string;
  birthDate?: string;
  height?: number;
  weight?: number;
  bodyFatPercentage?: number;
  notes?: string;
  goal?: string | null;
  goalDate?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface CreateExerciseData {
  name: string;
  category: ExerciseCategory | string;
  movementPattern?: MovementPattern | string;
  evaluationType?: EvaluationType | string;
  improvementDirection?: ImprovementDirection | string;
  defaultUnit: PerformanceUnit;
  measurementFields?: MeasurementField[];
  variantGroups?: VariantGroup[];
  description?: string;
  muscleGroup?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface UpdateExerciseData {
  name?: string;
  category?: ExerciseCategory | string;
  movementPattern?: MovementPattern | string;
  evaluationType?: EvaluationType | string;
  improvementDirection?: ImprovementDirection | string;
  defaultUnit?: PerformanceUnit;
  measurementFields?: MeasurementField[];
  variantGroups?: VariantGroup[];
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  muscleGroup?: string | null;
}

export interface CreateTrainerData {
  name: string;
  email: string;
  password: string;
  active?: boolean;
}

export interface UpdateTrainerData {
  name?: string;
  email?: string;
  active?: boolean;
}

export interface CreatePerformanceData {
  value: number | string;
  unit: PerformanceUnit;
  date: string;               // ISO 8601
  weight?: number;
  repetitions?: number;
  duration?: number;
  distance?: number;
  notes?: string;
  variants?: Record<string, string>;
}

// User info returned by the API (includes role)
export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface DashboardOverview {
  period: { from: string; to: string; days: number };
  totals: {
    completedSessions: number;
    previousCompletedSessions: number;
    series: number;
    previousSeries: number;
    trainedClients: number;
    previousTrainedClients: number;
  };
  daily: Array<{ date: string; sessions: number; series: number }>;
  activeSessions: Array<{ id: string; clientId: string; clientName: string; trainerName: string; startedAt: string; seriesCount: number }>;
  trainers: Array<{ id: string; name: string; sessions: number; series: number }>;
  recentSessions: Array<{ id: string; clientId: string; clientName: string; trainerName: string; completedAt: string; exerciseCount: number; seriesCount: number }>;
  clientsToReactivate: Array<{ id: string; name: string; lastSessionAt: string | null; daysSince: number | null }>;
}

export interface ExerciseLibraryItem {
  slug: string;
  name: string;
  muscleGroup: string;
  category: string;
  evaluationType: string;
  defaultUnit: string;
  /** Part of the starter pack every new center begins with. */
  starter: boolean;
  /** The center already has this exercise. */
  added: boolean;
}

export interface ExerciseLibrary {
  groups: Array<{ key: string; label: string }>;
  exercises: ExerciseLibraryItem[];
}

export interface ExerciseLibraryImportResult {
  created: number;
  reactivated: number;
  skipped: number;
}

export interface ClientMeasurement {
  id: string;
  clientId: string;
  measuredAt: string;          // ISO 8601
  weight: number | null;       // kg
  bodyFatPercentage: number | null;
  muscleMass: number | null;   // kg
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MeasurementInput {
  measuredAt: string;          // YYYY-MM-DD
  weight?: number | null;
  bodyFatPercentage?: number | null;
  muscleMass?: number | null;
  notes?: string | null;
}

export interface ClientGoalInput {
  goal: string | null;
  goalDate: string | null;     // YYYY-MM-DD
}
