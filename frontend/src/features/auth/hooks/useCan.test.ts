import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCan } from './useCan';

const mocks = vi.hoisted(() => ({ useAuthUser: vi.fn(), getAuthUser: vi.fn() }));

vi.mock('@features/auth/hooks/useAuthUser', () => ({ useAuthUser: mocks.useAuthUser }));
vi.mock('@features/auth/model/auth-store', () => ({ getAuthUser: mocks.getAuthUser }));

describe('useCan', () => {
  beforeEach(() => {
    mocks.getAuthUser.mockReturnValue({ id: 'u1', role: 'TRAINER' });
  });

  it('uses the /auth/me flags when loaded', () => {
    mocks.useAuthUser.mockReturnValue({ data: { id: 'u1', role: 'TRAINER', canManageClients: true } });
    expect(renderHook(() => useCan('clients')).result.current).toBe(true);
    expect(renderHook(() => useCan('exercises')).result.current).toBe(false);
  });

  it('falls back to the stored user while /auth/me loads', () => {
    mocks.useAuthUser.mockReturnValue({ data: undefined });
    expect(renderHook(() => useCan('plans')).result.current).toBe(false);

    mocks.getAuthUser.mockReturnValue({ id: 'u1', role: 'ADMIN' });
    expect(renderHook(() => useCan('plans')).result.current).toBe(true);
  });
});
