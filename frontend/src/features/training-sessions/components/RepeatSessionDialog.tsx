import { useState } from 'react';
import { Repeat } from 'lucide-react';
import { Button, Dialog } from '@shared/components/ui';
import { useClients } from '@features/clients/hooks/useClients';
import { useRepeatSession } from '@features/training-sessions/hooks/useTrainingSessions';
import type { TrainingSession } from '@shared/types/api';

/** Confirms repeating a completed session: new active session with the same exercises and no series. */
export function RepeatSessionDialog({
  session,
  onClose,
  onCreated,
}: {
  session: TrainingSession;
  onClose: () => void;
  onCreated: (created: TrainingSession) => void;
}) {
  const { data: clients = [], isLoading, isError } = useClients();
  const repeat = useRepeatSession();
  const activeClients = clients.filter((item) => item.status === 'ACTIVE');
  const [chosen, setChosen] = useState<string | null>(null);
  const defaultId = activeClients.some((item) => item.id === session.clientId) ? session.clientId : '';
  const clientId = chosen ?? defaultId;

  const confirm = async () => {
    if (!clientId) return;
    const created = await repeat.mutateAsync({ sourceSessionId: session.id, clientId }).catch(() => null);
    if (created) onCreated(created);
  };

  return (
    <Dialog label="Repetir sesión" onClose={onClose} className="max-w-md">
      <h2 className="pr-8 text-xl font-bold text-text-primary">Repetir sesión</h2>
      <p className="mt-2 text-sm leading-6 text-text-secondary">
        Se creará una sesión nueva con los mismos ejercicios y sin series. Esta sesión quedará como referencia.
      </p>
      <label htmlFor="repeat-session-client" className="mt-4 block text-sm font-semibold text-text-secondary">Cliente</label>
      {isLoading ? (
        <p className="mt-2 text-sm text-text-muted">Cargando clientes...</p>
      ) : isError ? (
        <p role="alert" className="mt-2 text-sm text-danger">No se pudieron cargar los clientes</p>
      ) : (
        <select
          id="repeat-session-client"
          value={clientId}
          onChange={(event) => setChosen(event.target.value)}
          disabled={repeat.isPending}
          className="focus-ring mt-2 min-h-12 w-full rounded-xl border border-white/[0.08] bg-background/60 px-3 text-text-primary"
        >
          {!clientId && <option value="">Selecciona un cliente</option>}
          {activeClients.map((item) => (
            <option key={item.id} value={item.id}>{item.firstName} {item.lastName}</option>
          ))}
        </select>
      )}
      {repeat.isError && (
        <p role="alert" className="mt-3 text-sm text-danger">No se pudo crear la sesión. Comprueba que no tengas otra sesión activa.</p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onClose} disabled={repeat.isPending} className="min-h-12 whitespace-nowrap sm:px-6">Cancelar</Button>
        <Button type="button" variant="primary" onClick={() => void confirm()} disabled={!clientId || repeat.isPending} className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap sm:px-6">
          <Repeat size={16} aria-hidden="true" />
          {repeat.isPending ? 'Creando...' : 'Repetir sesión'}
        </Button>
      </div>
    </Dialog>
  );
}
