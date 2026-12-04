import { Navigate, Outlet } from 'react-router-dom';
import { useAuthUser } from '@features/auth/hooks/useAuthUser';
import { getAuthUser } from '@features/auth/model/auth-store';
import { can, type Permission } from '@shared/auth/permissions';

/** Lets ADMINs and trainers holding the permission through; others go home. */
export default function PermissionRoute({ permission }: { permission: Permission }) {
  const { data, isLoading } = useAuthUser();
  const user = data ?? getAuthUser();
  if (!user && isLoading) return <div className="p-6 text-text-secondary">Cargando...</div>;
  if (!can(user, permission)) return <Navigate to="/trainer" replace />;
  return <Outlet />;
}
