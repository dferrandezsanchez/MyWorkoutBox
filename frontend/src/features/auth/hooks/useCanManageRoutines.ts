import { useCan } from '@features/auth/hooks/useCan';

/** Routine-template permission of the signed-in user. */
export function useCanManageRoutines(): boolean {
  return useCan('routines');
}
