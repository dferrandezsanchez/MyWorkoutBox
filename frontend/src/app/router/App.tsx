import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '@features/auth/components/ProtectedRoute';
import PermissionRoute from '@features/auth/components/PermissionRoute';

const LoginPage = React.lazy(() => import('@app/pages/LoginPage'));
const RootRedirectPage = React.lazy(() => import('@app/pages/RootRedirectPage'));
const DashboardPage = React.lazy(() => import('@app/pages/DashboardPage'));
const TrainerPage = React.lazy(() => import('@app/pages/TrainerPage'));
const AccountPage = React.lazy(() => import('@app/pages/TrainerAccountPage'));
const ClientProfilePage = React.lazy(() => import('@app/pages/ClientProfilePage'));
const ExerciseHistoryPage = React.lazy(() => import('@app/pages/ExerciseHistoryPage'));
const ClientsAdminPage = React.lazy(() => import('@app/pages/ClientsAdminPage'));
const ExercisesAdminPage = React.lazy(() => import('@app/pages/ExercisesAdminPage'));
const ClientEditPage = React.lazy(() => import('@app/pages/ClientEditPage'));
const TrainersAdminPage = React.lazy(() => import('@app/pages/TrainersAdminPage'));
const TenantSettingsPage = React.lazy(() => import('@app/pages/TenantSettingsPage'));
const TrainingSessionPage = React.lazy(() => import('@app/pages/TrainingSessionPage'));
const NewTrainingSessionPage = React.lazy(() => import('@app/pages/NewTrainingSessionPage'));
const TrainerClientsPage = React.lazy(() => import('@app/pages/TrainerClientsPage'));
const RoutinesPage = React.lazy(() => import('@app/pages/RoutinesPage'));
const RoutineEditorPage = React.lazy(() => import('@app/pages/RoutineEditorPage'));
const RoutineProgramEditorPage = React.lazy(() => import('@app/pages/RoutineProgramEditorPage'));

const LoadingFallback = (
  <div className="flex min-h-dvh items-center justify-center">
    <div className="text-text-secondary">Cargando...</div>
  </div>
);

export default function App() {
  return (
    <Suspense fallback={LoadingFallback}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<RootRedirectPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected routes — any authenticated user */}
        <Route element={<ProtectedRoute />}>
          <Route path="/trainer" element={<TrainerPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/trainer/account" element={<Navigate to="/account?mode=trainer" replace />} />
          <Route path="/trainer/sessions/:id" element={<TrainingSessionPage />} />
          <Route path="/trainer/sessions/new" element={<NewTrainingSessionPage />} />
          <Route path="/trainer/clients" element={<TrainerClientsPage />} />
          <Route path="/clients/:id" element={<ClientProfilePage />} />
          <Route path="/routines" element={<RoutinesPage />} />
          <Route path="/routines/new" element={<RoutineEditorPage />} />
          <Route path="/routines/:id" element={<RoutineEditorPage />} />
          <Route path="/routines/programs" element={<Navigate to="/routines?tab=programas" replace />} />
          <Route path="/routines/programs/new" element={<RoutineProgramEditorPage />} />
          <Route path="/routines/programs/:id" element={<RoutineProgramEditorPage />} />
          <Route
            path="/clients/:id/exercises/:exerciseId"
            element={<ExerciseHistoryPage />}
          />

          {/* Trainers with the matching permission */}
          <Route element={<PermissionRoute permission="clients" />}>
            <Route path="/admin/clients/:id" element={<ClientEditPage />} />
          </Route>
          <Route element={<PermissionRoute permission="exercises" />}>
            <Route path="/admin/exercises" element={<ExercisesAdminPage />} />
          </Route>
        </Route>

        {/* Protected routes — ADMIN only */}
        <Route element={<ProtectedRoute requiredRole="ADMIN" />}>
          <Route path="/admin" element={<DashboardPage />} />
          <Route path="/admin/clients" element={<ClientsAdminPage />} />
          <Route path="/admin/trainers" element={<TrainersAdminPage />} />
          <Route path="/admin/settings" element={<TenantSettingsPage />} />
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
