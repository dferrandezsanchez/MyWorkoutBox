import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Pencil, ChevronLeft, ChevronRight, ClipboardList, History, ListPlus, Play, Repeat, TrendingUp, Trophy } from 'lucide-react';
import Avatar from '@shared/components/Avatar';
import AppShell from '@app/layout/AppShell';
import { Button, EmptyState, Panel, StatusBadge } from '@shared/components/ui';
import { ClientGoalCard } from '@features/clients/components/ClientGoalCard';
import { useClient } from '@features/clients/hooks/useClients';
import { MeasurementsSection } from '@features/measurements/components/MeasurementsSection';
import { ClientRoutinePlanSection } from '@features/routines/components/ClientRoutinePlanSection';
import { useCan } from '@features/auth/hooks/useCan';
import { useCurrentPerformances } from '@features/performances/hooks/usePerformances';
import { formatPerformance } from '@features/performances/utils/exerciseTemplates';
import { getPerformanceTrend, getTrendBars } from '@features/performances/utils/performanceTrend';
import { useActiveSession, useClientSessions, useStartSession } from '@features/training-sessions/hooks/useTrainingSessions';
import { SaveSessionAsRoutineDialog } from '@features/routines/components/SaveSessionAsRoutineDialog';
import { RepeatSessionDialog } from '@features/training-sessions/components/RepeatSessionDialog';
import { summarizeSession } from '@features/training-sessions/utils/routines';
import { useActiveTenant } from '@shared/tenant/useActiveTenant';
import type { CurrentMark, TrainingSession } from '@shared/types/api';

const SESSIONS_PREVIEW = 5;

function calculateAge(birthDate: string): number {
  return Math.floor(
    (Date.now() - new Date(birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000),
  );
}

function formatAge(birthDate: string): string {
  const age = calculateAge(birthDate);
  return age >= 12 && age <= 90 ? `${age} años` : 'Edad pendiente';
}

export default function ClientProfilePage() {
  const { id: clientId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const canManagePlans = useCan('plans');
  const canEditClient = useCan('clients');

  const { data: client, isLoading: isLoadingClient, isError: isErrorClient } = useClient(clientId!);
  const {
    data: currentPerformances,
    isLoading: isLoadingPerformances,
    isError: isErrorPerformances,
  } = useCurrentPerformances(clientId!);
  const { data: activeSession } = useActiveSession();
  const { data: clientSessions = [] } = useClientSessions(clientId!);
  const startSession = useStartSession();
  const { tenant } = useActiveTenant();
  const canManageRoutines = useCan('routines');
  const measurementsEnabled = tenant?.measurementsEnabled ?? false;

  const [showAllSessions, setShowAllSessions] = useState(false);
  const [repeatSource, setRepeatSource] = useState<TrainingSession | null>(null);
  const [saveSource, setSaveSource] = useState<TrainingSession | null>(null);
  const visibleSessions = showAllSessions ? clientSessions : clientSessions.slice(0, SESSIONS_PREVIEW);
  const withMarks = (currentPerformances ?? []).filter((item) => item.record != null);
  const withoutMarks = (currentPerformances ?? []).filter((item) => item.record == null);

  const isLoading = isLoadingClient || isLoadingPerformances;
  const isError = isErrorClient || isErrorPerformances;

  const openSession = async () => {
    if (activeSession) {
      void navigate(`/trainer/sessions/${activeSession.id}`);
      return;
    }
    const session = await startSession.mutateAsync(clientId!);
    void navigate(`/trainer/sessions/${session.id}`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <p className="text-text-secondary">Cargando cliente...</p>
      </div>
    );
  }

  if (isError || !client) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <p className="text-danger">Error al cargar el cliente</p>
      </div>
    );
  }

  return (
    <AppShell title="Ficha cliente">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => navigate(-1)} className="-ml-2 inline-flex items-center gap-1.5 px-3">
            <ChevronLeft size={18} />
            Volver
          </Button>
          <div className="flex items-center gap-2">
            {canEditClient && (
              <Button variant="secondary" onClick={() => navigate(`/admin/clients/${client.id}`)} className="inline-flex items-center gap-1.5">
                <Pencil size={15} />
                Editar cliente
              </Button>
            )}
            <StatusBadge status={client.status} />
          </div>
        </div>

        <Panel className="relative overflow-hidden p-5 sm:p-7">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-primary/70 via-primary/25 to-transparent" />
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar
                firstName={client.firstName}
                lastName={client.lastName}
                size="lg"
              />
              <div className="min-w-0">
                <p className="eyebrow">Cliente activo</p>
                <h1 className="mt-1.5 truncate text-2xl font-bold text-text-primary sm:text-[2.25rem] sm:leading-[1.1]">
                  {client.firstName} {client.lastName}
                </h1>
                <p className="tabular mt-1 text-sm text-text-secondary">
                  {formatAge(client.birthDate)}
                  {client.height != null ? ` · ${client.height} cm` : ''}
                </p>
              </div>
            </div>

            <Button variant="primary" onClick={() => void openSession()} className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 sm:w-auto">
              <Play size={16} fill="currentColor" />
              {activeSession ? `Continuar sesión de ${activeSession.client.firstName}` : 'Iniciar entrenamiento'}
            </Button>
          </div>
        </Panel>

        {measurementsEnabled && <ClientGoalCard client={client} />}

        <section>
          <p className="eyebrow mb-3 flex items-center gap-2 px-1"><ClipboardList size={14} />Notas importantes</p>
          <Panel className="border-l-2 border-l-primary/70 p-4 sm:p-5">
            <p className="leading-7 text-text-secondary">{client.notes || 'No hay observaciones registradas para este cliente.'}</p>
          </Panel>
        </section>

        <section>
          <div className="mb-3 px-1">
            <p className="eyebrow">Entrenamientos</p>
            <h2 className="mt-1.5 text-xl font-bold text-text-primary">Sesiones anteriores</h2>
          </div>
          {clientSessions.length === 0 ? <EmptyState title="Sin sesiones finalizadas" /> : (
            <>
              <Panel className="overflow-hidden">
                <div className="divide-y divide-white/[0.06]">
                  {visibleSessions.map((session) => {
                    const summary = summarizeSession(session.exercises) || 'Sin ejercicios';
                    return (
                      <div key={session.id} className="flex items-stretch transition-colors duration-150 hover:bg-white/[0.03]">
                        <button type="button" onClick={() => navigate(`/trainer/sessions/${session.id}`)} className="group flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 text-left focus-ring sm:px-5">
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-background/60 text-text-secondary"><CalendarDays size={17} /></span>
                            <span className="min-w-0">
                              <span className="tabular block font-display font-bold text-text-primary">{new Date(session.startedAt).toLocaleDateString('es-ES')}<span className="ml-2 text-sm font-normal text-text-secondary">{session.trainerName}</span></span>
                              <span className="tabular block truncate text-xs text-text-muted">{summary}</span>
                            </span>
                          </span>
                          <ChevronRight size={18} className="shrink-0 text-text-muted transition-colors duration-150 group-hover:text-primary-soft" />
                        </button>
                        {canManageRoutines && (
                          <button
                            type="button"
                            onClick={() => setSaveSource(session)}
                            aria-label={`Guardar como rutina la sesión del ${new Date(session.startedAt).toLocaleDateString('es-ES')}`}
                            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 px-3 text-sm font-semibold text-primary-soft transition-colors hover:bg-white/[0.04] focus-ring"
                          >
                            <ListPlus size={16} aria-hidden="true" />
                            <span className="hidden whitespace-nowrap sm:inline">Guardar como rutina</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setRepeatSource(session)}
                          aria-label={`Repetir sesión del ${new Date(session.startedAt).toLocaleDateString('es-ES')}`}
                          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 px-3 text-sm font-semibold text-primary-soft transition-colors hover:bg-white/[0.04] focus-ring"
                        >
                          <Repeat size={16} aria-hidden="true" />
                          <span className="hidden sm:inline">Repetir</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </Panel>
              {clientSessions.length > SESSIONS_PREVIEW && (
                <Button variant="ghost" onClick={() => setShowAllSessions((value) => !value)} className="mt-2 min-h-11 w-full">
                  {showAllSessions ? 'Ver menos' : `Ver todas (${clientSessions.length})`}
                </Button>
              )}
            </>
          )}
        </section>

        <ClientRoutinePlanSection
          clientId={client.id}
          canManage={canManagePlans && client.status === 'ACTIVE'}
          onOpenRoutines={() => navigate(`/routines${location.search.includes('mode=admin') ? '?mode=admin' : ''}`)}
        />

        {measurementsEnabled && (
          <MeasurementsSection clientId={client.id} clientName={`${client.firstName} ${client.lastName}`} goalDate={client.goalDate} />
        )}

        <section>
          <div className="mb-3 px-1">
            <p className="eyebrow">Marcas</p>
            <h2 className="mt-1.5 text-xl font-bold text-text-primary">Ejercicios de referencia</h2>
            <p className="mt-0.5 text-sm text-text-muted">Última marca, mejor registro e histórico.</p>
          </div>

          {!currentPerformances || currentPerformances.length === 0 ? (
            <EmptyState title="No hay ejercicios activos" />
          ) : (
            <div className="space-y-3">
              {withMarks.length > 0 && (
                <Panel className="divide-y divide-white/[0.06] overflow-hidden">
                  {withMarks.map((item) => (
                    <ExerciseMarkRow key={item.exerciseId} item={item} clientId={clientId!} />
                  ))}
                </Panel>
              )}
              {withoutMarks.length > 0 && (
                <details className="group">
                  <summary className="focus-ring flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-1 text-sm font-semibold text-text-secondary">
                    <ChevronRight size={16} aria-hidden="true" className="transition-transform group-open:rotate-90" />
                    Sin marcas ({withoutMarks.length})
                  </summary>
                  <Panel className="mt-2 divide-y divide-white/[0.06] overflow-hidden">
                    {withoutMarks.map((item) => (
                      <ExerciseMarkRow key={item.exerciseId} item={item} clientId={clientId!} />
                    ))}
                  </Panel>
                </details>
              )}
            </div>
          )}
        </section>
      </div>
      {saveSource && (
        <SaveSessionAsRoutineDialog
          session={saveSource}
          clientName={`${client.firstName} ${client.lastName}`.trim()}
          onClose={() => setSaveSource(null)}
          onOpenRoutine={(id) => void navigate(`/routines/${id}`)}
        />
      )}
      {repeatSource && (
        <RepeatSessionDialog
          session={repeatSource}
          onClose={() => setRepeatSource(null)}
          onCreated={(created) => void navigate(`/trainer/sessions/${created.id}`)}
        />
      )}
    </AppShell>
  );
}

function ExerciseMarkRow({
  item,
  clientId,
}: {
  item: CurrentMark;
  clientId: string;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const records = item.recentRecords ?? [];
  const trend = getPerformanceTrend(records, item.exercise.improvementDirection);
  const bars = getTrendBars(records);
  const progressing = trend === 'progressing';
  const hasRecord = Boolean(item.record);

  return (
    <button
      type="button"
      onClick={() => navigate(`/clients/${clientId}/exercises/${item.exerciseId}${location.search}`)}
      aria-label={`Ver histórico de ${item.exerciseName}`}
      className="group flex min-h-[76px] w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-white/[0.03] active:bg-white/[0.05] focus-ring sm:px-5"
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-display text-base font-bold text-text-primary">{item.exerciseName}</span>
          {progressing && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success ring-1 ring-success/25">
              <TrendingUp size={12} aria-hidden="true" />
              Progresa
            </span>
          )}
        </span>
        {hasRecord ? (
          <>
            <span className="tabular mt-1 flex items-center gap-1.5 truncate text-sm text-text-secondary">
              <History size={13} className="shrink-0 text-text-muted" aria-hidden="true" />
              <span className="sr-only">Última:</span>
              <span className="truncate">{formatPerformance(item.record)}</span>
            </span>
            <span className="tabular mt-0.5 flex items-center gap-1.5 truncate text-sm font-semibold text-primary-soft">
              <Trophy size={13} className="shrink-0" aria-hidden="true" />
              <span className="sr-only">Mejor:</span>
              <span className="truncate">{formatPerformance(item.bestRecord)}</span>
            </span>
          </>
        ) : (
          <span className="mt-1 block text-sm text-text-muted">Sin marcas todavía</span>
        )}
      </span>

      {bars.length > 1 && (
        <span aria-hidden="true" className="flex h-9 w-16 shrink-0 items-end gap-[3px]">
          {bars.map((height, index) => (
            <span key={`${item.exerciseId}-${index}`} className="min-w-0 flex-1 rounded-t-[2px] bg-primary/25 last:bg-primary" style={{ height: `${Math.max(height, 8)}%` }} />
          ))}
        </span>
      )}
      <ChevronRight size={18} className="shrink-0 text-text-muted transition-colors duration-150 group-hover:text-primary-soft" aria-hidden="true" />
    </button>
  );
}
