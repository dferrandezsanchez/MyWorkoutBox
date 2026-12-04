import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TrainerPermissionsMatrix } from './TrainerPermissionsMatrix';
import type { Trainer } from '@shared/types/api';

const base = { active: true, createdAt: '', updatedAt: '' };
const trainers: Trainer[] = [
  { ...base, id: 'a', name: 'Ana Admin', email: 'a@x.com', role: 'ADMIN' },
  { ...base, id: 't', name: 'Tito Trainer', email: 't@x.com', role: 'TRAINER', canManageClients: true },
];

function mockMobile(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

describe('TrainerPermissionsMatrix', () => {
  afterEach(() => vi.restoreAllMocks());

  for (const mobile of [false, true]) {
    it(`renders and toggles permissions (${mobile ? 'mobile' : 'desktop'})`, () => {
      mockMobile(mobile);
      const onChange = vi.fn();
      render(<TrainerPermissionsMatrix trainers={trainers} isPending={(t) => t.id === 'a'} onChange={onChange} />);
      expect(screen.getByText('Ana Admin')).toBeTruthy();
      expect(screen.getAllByLabelText('Guardando').length).toBeGreaterThan(0);

      const clients = screen.getByRole('switch', { name: 'Permiso Clientes de Tito Trainer' });
      expect(clients.getAttribute('aria-checked')).toBe('true');
      fireEvent.click(clients);
      expect(onChange).toHaveBeenCalledWith(trainers[1], { canManageClients: false });

      const routines = screen.getByRole('switch', { name: 'Permiso Rutinas de Tito Trainer' });
      fireEvent.click(routines);
      expect(onChange).toHaveBeenCalledWith(trainers[1], { canManageRoutines: true });

      const adminSwitch = screen.getByRole('switch', { name: 'Permiso Clientes de Ana Admin' }) as HTMLButtonElement;
      expect(adminSwitch.disabled).toBe(true);
    });
  }
});
