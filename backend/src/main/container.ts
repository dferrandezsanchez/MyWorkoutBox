import {
  ChangePasswordUseCase,
  GetActiveRoleUseCase,
  GetCurrentTenantUseCase,
  GetMeUseCase,
  LoginUseCase,
  SelectTenantUseCase,
  UpdateCurrentTenantUseCase,
  UpdateMeUseCase,
} from '../application/auth';
import {
  AnonymizeClientUseCase,
  CreateClientUseCase,
  ExportClientUseCase,
  GetClientUseCase,
  ListClientsUseCase,
  SetClientStatusUseCase,
  UpdateClientGoalUseCase,
  UpdateClientUseCase,
} from '../application/clients';
import { GetDashboardOverviewUseCase } from '../application/dashboard';
import {
  CreateClientMeasurementUseCase,
  DeleteClientMeasurementUseCase,
  ListClientMeasurementsUseCase,
  UpdateClientMeasurementUseCase,
} from '../application/measurements';
import {
  CreateExerciseUseCase,
  GetExerciseUseCase,
  ImportExerciseLibraryUseCase,
  ListExerciseLibraryUseCase,
  ListExercisesUseCase,
  SetExerciseStatusUseCase,
  UpdateExerciseUseCase,
} from '../application/exercises';
import {
  CreatePerformanceUseCase,
  GetCurrentMarksUseCase,
  GetPerformanceHistoryUseCase,
} from '../application/performances';
import {
  AssignClientRoutinePlanUseCase,
  CreateRoutineProgramUseCase,
  CreateRoutineTemplateFromSessionUseCase,
  CreateRoutineTemplateUseCase,
  GetClientRoutinePlanUseCase,
  GetRoutineProgramUseCase,
  GetRoutineTemplateUseCase,
  ListRoutineProgramClientsUseCase,
  ListRoutineProgramsUseCase,
  ListRoutineTemplatesUseCase,
  RemoveClientRoutinePlanUseCase,
  SetClientRoutinePlanNextUseCase,
  SetRoutineProgramStatusUseCase,
  SetRoutineTemplateStatusUseCase,
  UpdateRoutineProgramUseCase,
  UpdateRoutineTemplateUseCase,
} from '../application/routines';
import {
  CreateTrainerUseCase,
  GetTrainerUseCase,
  ListTrainersUseCase,
  ResetTrainerPasswordUseCase,
  SetTrainerActiveUseCase,
  UpdateStaffAccessUseCase,
  UpdateTrainerUseCase,
} from '../application/trainers';
import {
  AddSessionExerciseUseCase,
  CompleteTrainingSessionUseCase,
  CreateSessionSeriesUseCase,
  DeleteSessionSeriesUseCase,
  DiscardTrainingSessionUseCase,
  GetActiveTrainingSessionUseCase,
  GetSessionOptionsUseCase,
  GetTrainingSessionUseCase,
  ListClientTrainingSessionsUseCase,
  ListTrainerTrainingSessionsUseCase,
  RemoveSessionExerciseUseCase,
  StartTrainingSessionUseCase,
  UpdateSessionSeriesUseCase,
} from '../application/training-sessions';
import {
  PrismaAuditLogRepository,
  PrismaClientRepository,
  PrismaExerciseRepository,
  PrismaMembershipRepository,
  PrismaPerformanceRepository,
  PrismaTenantRepository,
  PrismaTrainingSessionRepository,
  PrismaUserRepository,
} from '../infrastructure/repositories/prisma-repositories';
import {
  PrismaClientRoutinePlanRepository,
  PrismaRoutineProgramRepository,
  PrismaRoutineTemplateRepository,
} from '../infrastructure/repositories/prisma-routine-repositories';
import { PrismaDashboardRepository } from '../infrastructure/repositories/prisma-dashboard-repository';
import { PrismaMeasurementRepository } from '../infrastructure/repositories/prisma-measurement-repository';
import { BcryptPasswordHasher } from '../infrastructure/security/bcrypt-password-hasher';
import { JwtTokenService } from '../infrastructure/security/jwt-token-service';
import { SystemClock } from '../infrastructure/time/system-clock';

export function createContainer() {
  const users = new PrismaUserRepository();
  const memberships = new PrismaMembershipRepository();
  const tenants = new PrismaTenantRepository();
  const clients = new PrismaClientRepository();
  const exercises = new PrismaExerciseRepository();
  const performances = new PrismaPerformanceRepository();
  const auditLogs = new PrismaAuditLogRepository();
  const trainingSessions = new PrismaTrainingSessionRepository();
  const dashboard = new PrismaDashboardRepository();
  const routineTemplates = new PrismaRoutineTemplateRepository();
  const routinePlans = new PrismaClientRoutinePlanRepository();
  const routinePrograms = new PrismaRoutineProgramRepository();
  const measurements = new PrismaMeasurementRepository();

  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(process.env.JWT_SECRET, process.env.JWT_EXPIRES_IN ?? '8h');
  const clock = new SystemClock();

  return {
    tokenService,
    auth: {
      login: new LoginUseCase(users, memberships, passwordHasher, tokenService),
      selectTenant: new SelectTenantUseCase(users, memberships, tokenService),
      getMe: new GetMeUseCase(users, memberships),
      updateMe: new UpdateMeUseCase(users, memberships),
      changePassword: new ChangePasswordUseCase(users, passwordHasher),
      getCurrentTenant: new GetCurrentTenantUseCase(tenants),
      updateCurrentTenant: new UpdateCurrentTenantUseCase(tenants),
      getActiveRole: new GetActiveRoleUseCase(memberships),
    },
    clients: {
      list: new ListClientsUseCase(clients),
      get: new GetClientUseCase(clients),
      create: new CreateClientUseCase(clients, auditLogs, measurements, tenants, memberships, clock),
      update: new UpdateClientUseCase(clients, auditLogs, memberships),
      setStatus: new SetClientStatusUseCase(clients, auditLogs),
      exportData: new ExportClientUseCase(clients, performances, trainingSessions, auditLogs, measurements),
      anonymize: new AnonymizeClientUseCase(clients, auditLogs, measurements),
      updateGoal: new UpdateClientGoalUseCase(clients, auditLogs),
    },
    exercises: {
      list: new ListExercisesUseCase(exercises),
      get: new GetExerciseUseCase(exercises),
      create: new CreateExerciseUseCase(exercises, memberships),
      update: new UpdateExerciseUseCase(exercises, memberships),
      setStatus: new SetExerciseStatusUseCase(exercises),
      listLibrary: new ListExerciseLibraryUseCase(exercises),
      importLibrary: new ImportExerciseLibraryUseCase(exercises),
    },
    performances: {
      create: new CreatePerformanceUseCase(clients, exercises, performances, auditLogs, clock),
      getCurrentMarks: new GetCurrentMarksUseCase(clients, exercises, performances),
      getHistory: new GetPerformanceHistoryUseCase(clients, exercises, performances),
    },
    trainers: {
      list: new ListTrainersUseCase(memberships),
      get: new GetTrainerUseCase(memberships),
      create: new CreateTrainerUseCase(users, memberships, passwordHasher),
      update: new UpdateTrainerUseCase(users, memberships),
      setActive: new SetTrainerActiveUseCase(memberships),
      resetPassword: new ResetTrainerPasswordUseCase(users, memberships, passwordHasher),
      updateAccess: new UpdateStaffAccessUseCase(memberships, auditLogs),
    },
    measurements: {
      list: new ListClientMeasurementsUseCase(measurements, clients, tenants),
      create: new CreateClientMeasurementUseCase(measurements, clients, tenants, auditLogs, clock),
      update: new UpdateClientMeasurementUseCase(measurements, clients, tenants, auditLogs, clock),
      delete: new DeleteClientMeasurementUseCase(measurements, clients, tenants, auditLogs),
    },
    routines: {
      list: new ListRoutineTemplatesUseCase(routineTemplates),
      get: new GetRoutineTemplateUseCase(routineTemplates),
      create: new CreateRoutineTemplateUseCase(routineTemplates, exercises, memberships, auditLogs),
      createFromSession: new CreateRoutineTemplateFromSessionUseCase(routineTemplates, trainingSessions, exercises, memberships, auditLogs),
      update: new UpdateRoutineTemplateUseCase(routineTemplates, exercises, memberships, auditLogs),
      setStatus: new SetRoutineTemplateStatusUseCase(routineTemplates, memberships, auditLogs),
      getClientPlan: new GetClientRoutinePlanUseCase(routinePlans, clients),
      assignClientPlan: new AssignClientRoutinePlanUseCase(routinePlans, routineTemplates, clients, memberships, auditLogs, routinePrograms),
      removeClientPlan: new RemoveClientRoutinePlanUseCase(routinePlans, clients, memberships, auditLogs),
      setClientPlanNext: new SetClientRoutinePlanNextUseCase(routinePlans, clients, memberships, auditLogs),
    },
    routinePrograms: {
      list: new ListRoutineProgramsUseCase(routinePrograms),
      get: new GetRoutineProgramUseCase(routinePrograms),
      create: new CreateRoutineProgramUseCase(routinePrograms, routineTemplates, memberships, auditLogs),
      update: new UpdateRoutineProgramUseCase(routinePrograms, routineTemplates, routinePlans, memberships, auditLogs),
      setStatus: new SetRoutineProgramStatusUseCase(routinePrograms, memberships, auditLogs),
      listClients: new ListRoutineProgramClientsUseCase(routinePrograms, routinePlans, clients),
    },
    dashboard: {
      overview: new GetDashboardOverviewUseCase(dashboard, clock),
    },
    trainingSessions: {
      start: new StartTrainingSessionUseCase(trainingSessions, clients, auditLogs, clock, routineTemplates, routinePlans),
      options: new GetSessionOptionsUseCase(clients, routineTemplates, routinePlans),
      getActive: new GetActiveTrainingSessionUseCase(trainingSessions),
      get: new GetTrainingSessionUseCase(trainingSessions),
      listByClient: new ListClientTrainingSessionsUseCase(trainingSessions, clients),
      listByTrainer: new ListTrainerTrainingSessionsUseCase(trainingSessions),
      addExercise: new AddSessionExerciseUseCase(trainingSessions, exercises),
      removeExercise: new RemoveSessionExerciseUseCase(trainingSessions),
      createSeries: new CreateSessionSeriesUseCase(trainingSessions, performances, auditLogs, clock),
      updateSeries: new UpdateSessionSeriesUseCase(trainingSessions, performances, auditLogs, clock),
      deleteSeries: new DeleteSessionSeriesUseCase(trainingSessions, performances, auditLogs),
      complete: new CompleteTrainingSessionUseCase(trainingSessions, auditLogs, clock, routinePlans),
      discard: new DiscardTrainingSessionUseCase(trainingSessions, auditLogs),
    },
  };
}

export type AppContainer = ReturnType<typeof createContainer>;
