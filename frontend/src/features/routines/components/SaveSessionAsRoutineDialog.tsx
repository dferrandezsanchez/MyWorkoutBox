import { useState, type FormEvent } from 'react';
import { CheckCircle2, ListPlus } from 'lucide-react';
import { Button, Dialog } from '@shared/components/ui';
import { useCreateRoutineFromSession } from '@features/routines/hooks/useRoutines';
import type { RoutineTemplate, TrainingSession } from '@shared/types/api';

const NAME_MAX_LENGTH = 191;

/** Saves a completed session as a routine template (same exercises, targets preloaded from its series). */
export function SaveSessionAsRoutineDialog({
  session,
  clientName,
  onClose,
  onOpenRoutine,
}: {
  session: TrainingSession;
  clientName: string;
  onClose: () => void;
  onOpenRoutine: (routineId: string) => void;
}) {
  const create = useCreateRoutineFromSession();
  const [name, setName] = useState(`Sesión del ${new Date(session.startedAt).toLocaleDateString('es-ES')} · ${clientName}`);
  const [created, setCreated] = useState<RoutineTemplate | null>(null);
  const trimmed = name.trim();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed) return;
    const routine = await create.mutateAsync({ sessionId: session.id, name: trimmed }).catch(() => null);
    if (routine) setCreated(routine);
  };

  if (created) {
    return (
      <Dialog label="Guardar como rutina" onClose={onClose} className="max-w-md">
        <h2 className="pr-8 text-xl font-bold text-text-primary">Guardar como rutina</h2>
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-text-secondary">
          <CheckCircle2 size={16} className="shrink-0 text-primary-soft" aria-hidden="true" />
          Rutina «{created.name}» creada.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} className="min-h-12 whitespace-nowrap sm:px-6">Cerrar</Button>
          <Button type="button" variant="primary" onClick={() => onOpenRoutine(created.id)} className="min-h-12 whitespace-nowrap sm:px-6">Ver rutina</Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog label="Guardar como rutina" onClose={onClose} className="max-w-md">
      <form onSubmit={(event) => void submit(event)}>
        <h2 className="pr-8 text-xl font-bold text-text-primary">Guardar como rutina</h2>
        <label htmlFor="save-routine-name" className="mt-4 block text-sm font-semibold text-text-secondary">Nombre de la rutina</label>
        <input
          id="save-routine-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX_LENGTH}
          required
          disabled={create.isPending}
          className="focus-ring mt-2 min-h-12 w-full rounded-xl border border-white/[0.08] bg-background/60 px-3 text-text-primary"
        />
        {create.isError && (
          <p role="alert" className="mt-3 text-sm text-danger">No se pudo guardar la rutina. Revisa el nombre e inténtalo de nuevo.</p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={onClose} disabled={create.isPending} className="min-h-12 whitespace-nowrap sm:px-6">Cancelar</Button>
          <Button type="submit" variant="primary" disabled={!trimmed || create.isPending} className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap sm:px-6">
            <ListPlus size={16} aria-hidden="true" />
            {create.isPending ? 'Guardando...' : 'Guardar rutina'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
