import { useEffect, useState } from 'react';
import { Loader2, Lock, ShieldCheck } from 'lucide-react';
import { PERMISSION_FLAGS, type Permission } from '@shared/auth/permissions';
import type { Trainer, UpdateStaffAccessData } from '@shared/types/api';

type PermissionFlags = Required<Omit<UpdateStaffAccessData, 'role'>>;

const ADMIN_LOCK_HINT = 'Los administradores tienen todos los permisos';

const PERMISSION_COLUMNS: Array<{ permission: Permission; label: string; hint: string }> = [
  { permission: 'clients', label: 'Clientes', hint: 'Crear y editar' },
  { permission: 'exercises', label: 'Ejercicios', hint: 'Crear y editar' },
  { permission: 'routines', label: 'Rutinas', hint: 'Plantillas' },
  { permission: 'plans', label: 'Planes', hint: 'Programas y plan de cliente' },
];

function isChecked(trainer: Trainer, permission: Permission): boolean {
  return trainer.role === 'ADMIN' || Boolean(trainer[PERMISSION_FLAGS[permission]]);
}

function PermissionSwitch({ checked, locked, disabled, label, onToggle }: {
  checked: boolean;
  locked: boolean;
  disabled: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={locked ? ADMIN_LOCK_HINT : undefined}
      disabled={locked || disabled}
      onClick={onToggle}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full disabled:cursor-not-allowed focus-ring"
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-150 ${checked ? 'bg-primary' : 'bg-white/15'} ${locked || disabled ? 'opacity-60' : ''}`}
      >
        <span className={`flex h-5 w-5 items-center justify-center rounded-full bg-white shadow transition-transform duration-150 ${checked ? 'translate-x-6' : 'translate-x-1'}`}>
          {locked && <Lock size={11} className="text-background" />}
        </span>
      </span>
    </button>
  );
}

const MOBILE_QUERY = '(max-width: 767px)';

function useIsMobile(): boolean {
  const supported = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const [mobile, setMobile] = useState(() => (supported ? window.matchMedia(MOBILE_QUERY).matches : false));
  useEffect(() => {
    if (!supported) return undefined;
    const mql = window.matchMedia(MOBILE_QUERY);
    const handler = () => setMobile(mql.matches);
    handler();
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [supported]);
  return mobile;
}

interface TrainerPermissionsMatrixProps {
  trainers: Trainer[];
  isPending: (trainer: Trainer) => boolean;
  onChange: (trainer: Trainer, flags: Partial<PermissionFlags>) => void;
}

export function TrainerPermissionsMatrix({ trainers, isPending, onChange }: TrainerPermissionsMatrixProps) {
  const isMobile = useIsMobile();
  return (
    <section aria-labelledby="team-permissions-title" className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
      <div className="border-b border-white/[0.06] px-4 py-4 sm:px-5">
        <h2 id="team-permissions-title" className="text-lg font-bold text-text-primary">Permisos del equipo</h2>
        <p className="mt-1 text-sm text-text-secondary">Activa o desactiva lo que puede hacer cada entrenador. Los cambios se guardan al instante.</p>
      </div>
      {isMobile ? (
        <ul className="space-y-3 p-3">
          {trainers.map((trainer) => {
            const admin = trainer.role === 'ADMIN';
            const pending = isPending(trainer);
            return (
              <li key={trainer.id} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-text-primary">{trainer.name}</p>
                    <p className="truncate text-sm text-text-secondary">{trainer.email}</p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/[0.11] px-2 py-0.5 text-xs font-semibold text-text-secondary">
                    {admin && <ShieldCheck size={12} aria-hidden="true" />}
                    {admin ? 'Administrador' : 'Entrenador'}
                  </span>
                </div>
                <ul className="mt-2 divide-y divide-white/[0.06]">
                  {PERMISSION_COLUMNS.map(({ permission, label, hint }) => {
                    const checked = isChecked(trainer, permission);
                    return (
                      <li key={permission} className="flex min-h-[44px] items-center justify-between gap-3 py-1">
                        <div className="min-w-0">
                          <p className="text-base font-semibold text-text-primary">{label}</p>
                          <p className="text-xs text-text-muted">{hint}</p>
                        </div>
                        <PermissionSwitch
                          checked={checked}
                          locked={admin}
                          disabled={pending}
                          label={`Permiso ${label} de ${trainer.name}`}
                          onToggle={() => onChange(trainer, { [PERMISSION_FLAGS[permission]]: !checked })}
                        />
                      </li>
                    );
                  })}
                </ul>
                {admin && (
                  <p className="mt-2 inline-flex items-center gap-1.5 border-t border-white/[0.06] pt-2 text-sm text-text-muted">
                    <Lock size={14} aria-hidden="true" />
                    {ADMIN_LOCK_HINT}
                  </p>
                )}
                {pending && <Loader2 size={16} className="mt-2 animate-spin text-text-muted" aria-label="Guardando" />}
              </li>
            );
          })}
        </ul>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.06] align-bottom">
              <th scope="col" className="sticky left-0 z-10 bg-surface px-4 py-3 text-sm font-semibold text-text-secondary sm:px-5">Miembro</th>
              {PERMISSION_COLUMNS.map(({ permission, label, hint }) => (
                <th key={permission} scope="col" className="px-3 py-3 text-center">
                  <span className="block text-base font-semibold text-text-primary">{label}</span>
                  <span className="block text-xs font-normal text-text-muted">{hint}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trainers.map((trainer) => {
              const admin = trainer.role === 'ADMIN';
              const pending = isPending(trainer);
              return (
                <tr key={trainer.id} className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.02]">
                  <th scope="row" className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-normal sm:px-5">
                    <p className="max-w-[220px] truncate text-base font-semibold text-text-primary">{trainer.name}</p>
                    <p className="max-w-[220px] truncate text-sm text-text-secondary">{trainer.email}</p>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-text-secondary">
                      {admin && <ShieldCheck size={12} aria-hidden="true" />}
                      {admin ? 'Administrador' : 'Entrenador'}
                    </span>
                    {admin && <span className="mt-1 block text-xs text-text-muted">{ADMIN_LOCK_HINT}</span>}
                    {pending && <Loader2 size={16} className="mt-1 animate-spin text-text-muted" aria-label="Guardando" />}
                  </th>
                  {PERMISSION_COLUMNS.map(({ permission, label }) => {
                    const checked = isChecked(trainer, permission);
                    return (
                      <td key={permission} className="px-3 py-3 text-center">
                        <PermissionSwitch
                          checked={checked}
                          locked={admin}
                          disabled={pending}
                          label={`Permiso ${label} de ${trainer.name}`}
                          onToggle={() => onChange(trainer, { [PERMISSION_FLAGS[permission]]: !checked })}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
}
