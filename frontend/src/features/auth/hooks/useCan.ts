import { useAuthUser } from '@features/auth/hooks/useAuthUser';
import { getAuthUser } from '@features/auth/model/auth-store';
import { can, type Permission } from '@shared/auth/permissions';

export function useIsAdmin(): boolean {
  const { data } = useAuthUser();
  return (data ?? getAuthUser())?.role === 'ADMIN';
}

/**
 * Permission of the signed-in user. Uses `/auth/me` (seeded at login) because
 * the JWT only carries the role; trainers resolve to false until the user
 * payload is available.
 */
export function useCan(permission: Permission): boolean {
  const { data } = useAuthUser();
  return can(data ?? getAuthUser(), permission);
}
