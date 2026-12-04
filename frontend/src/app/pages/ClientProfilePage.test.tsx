import type { ReactNode } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Client, CurrentMark, TrainingSession } from '@shared/types/api';
import ClientProfilePage from './ClientProfilePage';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  repeat: vi.fn(),
  repeatState: { isPending: false, isError: false },
  canManage: true,
  canClients: true,
  start: vi.fn(),
  saveRoutine: vi.fn(),
  saveState: { isPending: false, isError: false },
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => mocks.navigate,
  useLocation: () => ({ search: '' }),
  useParams: () => ({ id: 'client-1' }),
}));
vi.mock('@app/layout/AppShell', () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock('@features/clients/components/ClientGoalCard', () => ({ ClientGoalCard: () => null }));
vi.mock('@features/measurements/components/MeasurementsSection', () => ({ MeasurementsSection: () => null }));
vi.mock('@features/routines/components/ClientRoutinePlanSection', () => ({ ClientRoutinePlanSection: () => <h2>Plan de rutinas</h2> }));
vi.mock('@features/auth/hooks/useCan', () => ({ useCan: (permission: string) => (permission === 'routines' && mocks.canManage) || (permission === 'clients' && mocks.canClients) }));
vi.mock('@shared/tenant/useActiveTenant', () => ({ useActiveTenant: () => ({ tenant: { measurementsEnabled: false } }) }));
vi.mock('@features/clients/hooks/useClients', () => ({
  useClient: () => ({ data: client, isLoading: false, isError: false }),
  useClients: () => ({
    data: [client, { ...client, id: 'client-2', firstName: 'Bea', lastName: 'Ruiz' }, { ...client, id: 'client-3', firstName: 'Inactiva', lastName: 'Baja', status: 'INACTIVE' }],
    isLoading: false,
    isError: false,
  }),
}));
vi.mock('@features/routines/hooks/useRoutines', () => ({
  useCreateRoutineFromSession: () => ({ mutateAsync: mocks.saveRoutine, ...mocks.saveState }),
}));
vi.mock('@features/performances/hooks/usePerformances', () => ({
  useCurrentPerformances: () => ({ data: marks, isLoading: false, isError: false }),
}));
vi.mock('@features/training-sessions/hooks/useTrainingSessions', () => ({
  useActiveSession: () => ({ data: null }),
  useClientSessions: () => ({ data: sessions }),
  useStartSession: () => ({ mutateAsync: mocks.start }),
  useRepeatSession: () => ({ mutateAsync: mocks.repeat, ...mocks.repeatState }),
}));

const client: Client = {
  id: 'client-1', firstName: 'Alex', lastName: 'Molina', birthDate: '1990-01-01', height: 178, weight: 78.5,
  notes: 'Objetivo: mejorar dominadas.', status: 'ACTIVE', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
};

const record = { id: 'r1', clientId: 'client-1', exerciseId: 'e1', trainerId: 't', trainerName: 'T', value: 80, unit: 'kg', repetitions: 8, date: '2026-07-01', createdAt: '', updatedAt: '' };

function mark(id: string, name: string, withRecord: boolean): CurrentMark {
  return {
    exerciseId: id, exerciseName: name, exercise: { id, name, improvementDirection: 'higher' },
    record: withRecord ? record : null, bestRecord: withRecord ? record : null, recentRecords: [],
  } as unknown as CurrentMark;
}

const marks = [mark('e1', 'Press banca', true), mark('e2', 'Remo', false), mark('e3', 'Dominadas', false)];

function session(index: number): TrainingSession {
  return {
    id: `session-${index}`, tenantId: 't', clientId: 'client-1', trainerId: 'tr', trainerName: 'Roberto', status: 'COMPLETED',
    startedAt: `2026-07-${String(20 - index).padStart(2, '0')}T10:00:00.000Z`, createdAt: '', updatedAt: '', client,
    exercises: [{
      id: `item-${index}`, sessionId: `session-${index}`, exerciseId: 'e1', position: 1, createdAt: '',
      exercise: { name: `Press ${index}` } as TrainingSession['exercises'][number]['exercise'],
      series: [{ ...record, id: `s${index}-1` }, { ...record, id: `s${index}-2` }] as TrainingSession['exercises'][number]['series'],
    }],
  };
}

let sessions: TrainingSession[] = [];

beforeEach(() => {
  vi.clearAllMocks();
  sessions = Array.from({ length: 7 }, (_, index) => session(index + 1));
  mocks.repeatState.isPending = false;
  mocks.repeatState.isError = false;
  mocks.canManage = true;
  mocks.saveState.isPending = false;
  mocks.saveState.isError = false;
});

describe('ClientProfilePage', () => {
  it('shows past sessions before the routine plan and marks', () => {
    render(<ClientProfilePage />);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent);
    expect(headings.indexOf('Sesiones anteriores')).toBeGreaterThanOrEqual(0);
    expect(headings.indexOf('Sesiones anteriores')).toBeLessThan(headings.indexOf('Plan de rutinas'));
    expect(headings.indexOf('Plan de rutinas')).toBeLessThan(headings.indexOf('Ejercicios de referencia'));
  });

  it('shows 5 sessions with a summary and expands with "Ver todas"', async () => {
    render(<ClientProfilePage />);
    expect(screen.getAllByRole('button', { name: /^Repetir sesión del/ })).toHaveLength(5);
    expect(screen.getByText('Press 1 2×8')).toBeInTheDocument();
    expect(screen.queryByText('Press 6 2×8')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver todas (7)' }));
    expect(screen.getAllByRole('button', { name: /^Repetir sesión del/ })).toHaveLength(7);
    expect(screen.getByText('Press 7 2×8')).toBeInTheDocument();
  });

  it('opens the session when clicking the card', async () => {
    render(<ClientProfilePage />);
    await userEvent.click(screen.getByText('Press 1 2×8'));
    expect(mocks.navigate).toHaveBeenCalledWith('/trainer/sessions/session-1');
  });

  it('lists only exercises with marks and folds the rest', () => {
    render(<ClientProfilePage />);
    const summary = screen.getByText('Sin marcas (2)');
    const details = summary.closest('details')!;
    expect(details).not.toHaveAttribute('open');
    expect(screen.getByRole('button', { name: 'Ver histórico de Press banca' })).toBeInTheDocument();
    expect(within(details).getByText('Remo')).toBeInTheDocument();
    expect(within(details).queryByText('Press banca')).not.toBeInTheDocument();
  });

  it('repeats a session for the same client by default and navigates to the new one', async () => {
    mocks.repeat.mockResolvedValue({ id: 'new-session' });
    render(<ClientProfilePage />);
    await userEvent.click(screen.getAllByRole('button', { name: /^Repetir sesión del/ })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Repetir sesión' });
    const select = within(dialog).getByLabelText('Cliente') as HTMLSelectElement;
    expect(select.value).toBe('client-1');
    expect(within(dialog).queryByText('Inactiva Baja')).not.toBeInTheDocument();
    await userEvent.selectOptions(select, 'client-2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Repetir sesión' }));
    expect(mocks.repeat).toHaveBeenCalledWith({ sourceSessionId: 'session-1', clientId: 'client-2' });
    expect(mocks.navigate).toHaveBeenCalledWith('/trainer/sessions/new-session');
  });

  it('shows an error when the repetition fails', async () => {
    mocks.repeatState.isError = true;
    render(<ClientProfilePage />);
    await userEvent.click(screen.getAllByRole('button', { name: /^Repetir sesión del/ })[0]);
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo crear la sesión');
  });

  it('shows "Guardar como rutina" only with the routines permission', () => {
    render(<ClientProfilePage />);
    expect(screen.getAllByRole('button', { name: /^Guardar como rutina la sesión del/ })).toHaveLength(5);
  });

  it('hides "Guardar como rutina" without permission', () => {
    mocks.canManage = false;
    render(<ClientProfilePage />);
    expect(screen.queryByRole('button', { name: /^Guardar como rutina/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Repetir sesión del/ })).toHaveLength(5);
  });

  it('saves a session as a routine with an editable name and links to it', async () => {
    mocks.saveRoutine.mockResolvedValue({ id: 'routine-9', name: 'Mi rutina' });
    render(<ClientProfilePage />);
    await userEvent.click(screen.getAllByRole('button', { name: /^Guardar como rutina la sesión del/ })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Guardar como rutina' });
    const input = within(dialog).getByLabelText('Nombre de la rutina') as HTMLInputElement;
    expect(input.value).toMatch(/^Sesión del .+ · Alex Molina$/);
    expect(mocks.navigate).not.toHaveBeenCalled();
    await userEvent.clear(input);
    expect(within(dialog).getByRole('button', { name: 'Guardar rutina' })).toBeDisabled();
    await userEvent.type(input, 'Mi rutina');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar rutina' }));
    expect(mocks.saveRoutine).toHaveBeenCalledWith({ sessionId: 'session-1', name: 'Mi rutina' });
    expect(await screen.findByRole('status')).toHaveTextContent('Mi rutina');
    await userEvent.click(screen.getByRole('button', { name: 'Ver rutina' }));
    expect(mocks.navigate).toHaveBeenCalledWith('/routines/routine-9');
  });

  it('shows an error when saving the routine fails', async () => {
    mocks.saveRoutine.mockRejectedValue(new Error('boom'));
    mocks.saveState.isError = true;
    render(<ClientProfilePage />);
    await userEvent.click(screen.getAllByRole('button', { name: /^Guardar como rutina la sesión del/ })[0]);
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar la rutina');
  });

  it('starts a training session, goes back and opens the client editor', async () => {
    mocks.start.mockResolvedValue({ id: 'sess-new' });
    render(<ClientProfilePage />);
    await userEvent.click(screen.getByRole('button', { name: /Iniciar entrenamiento/ }));
    expect(mocks.start).toHaveBeenCalledWith('client-1');
    expect(mocks.navigate).toHaveBeenCalledWith('/trainer/sessions/sess-new');
    await userEvent.click(screen.getByRole('button', { name: /Volver/ }));
    expect(mocks.navigate).toHaveBeenCalledWith(-1);
    await userEvent.click(screen.getByRole('button', { name: /Editar cliente/ }));
    expect(mocks.navigate).toHaveBeenCalledWith('/admin/clients/client-1');
    await userEvent.click(screen.getByRole('button', { name: 'Ver histórico de Press banca' }));
    expect(mocks.navigate).toHaveBeenCalledWith('/clients/client-1/exercises/e1');
  });
});
