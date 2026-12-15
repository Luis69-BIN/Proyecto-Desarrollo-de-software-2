import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';

vi.mock('keycloak-angular', () => ({
  createAuthGuard: (callback: unknown) => callback,
}));

import { authGuard, rolesGuard } from './auth.guards';

interface GuardData {
  authenticated: boolean;
  keycloak: { login: ReturnType<typeof vi.fn> };
  grantedRoles: { realmRoles: string[] };
}

function route(data: Record<string, unknown> = {}): ActivatedRouteSnapshot {
  return { data } as unknown as ActivatedRouteSnapshot;
}

function state(url: string): RouterStateSnapshot {
  return { url } as RouterStateSnapshot;
}

function guardData(overrides: Partial<GuardData> = {}): GuardData {
  return {
    authenticated: true,
    keycloak: { login: vi.fn().mockResolvedValue(undefined) },
    grantedRoles: { realmRoles: ['ADMIN'] },
    ...overrides,
  };
}

describe('auth guards', () => {
  it('authGuard permite el paso con sesión iniciada', async () => {
    const data = guardData();

    const resultado = await TestBed.runInInjectionContext(() =>
      (authGuard as unknown as (
        r: ActivatedRouteSnapshot,
        s: RouterStateSnapshot,
        d: GuardData,
      ) => Promise<boolean>)(route(), state('/calendario'), data),
    );

    expect(resultado).toBe(true);
    expect(data.keycloak.login).not.toHaveBeenCalled();
  });

  it('authGuard inicia sesión y bloquea cuando no hay sesión', async () => {
    const data = guardData({ authenticated: false });

    const resultado = await TestBed.runInInjectionContext(() =>
      (authGuard as unknown as (
        r: ActivatedRouteSnapshot,
        s: RouterStateSnapshot,
        d: GuardData,
      ) => Promise<boolean>)(route(), state('/reservas'), data),
    );

    expect(resultado).toBe(false);
    expect(data.keycloak.login).toHaveBeenCalledWith({
      redirectUri: `${window.location.origin}/reservas`,
    });
  });

  it('rolesGuard niega el paso sin autenticación', async () => {
    const data = guardData({ authenticated: false });

    const resultado = await TestBed.runInInjectionContext(() =>
      (rolesGuard as unknown as (
        r: ActivatedRouteSnapshot,
        s: RouterStateSnapshot,
        d: GuardData,
      ) => Promise<boolean>)(route(), state('/'), data),
    );

    expect(resultado).toBe(false);
  });

  it('rolesGuard permite cuando no se exigen roles', async () => {
    const data = guardData();

    const resultado = await TestBed.runInInjectionContext(() =>
      (rolesGuard as unknown as (
        r: ActivatedRouteSnapshot,
        s: RouterStateSnapshot,
        d: GuardData,
      ) => Promise<boolean>)(route({ roles: [] }), state('/'), data),
    );

    expect(resultado).toBe(true);
  });

  it('rolesGuard permite cuando el usuario tiene el rol', async () => {
    const data = guardData({ grantedRoles: { realmRoles: ['admin'] } });

    const resultado = await TestBed.runInInjectionContext(() =>
      (rolesGuard as unknown as (
        r: ActivatedRouteSnapshot,
        s: RouterStateSnapshot,
        d: GuardData,
      ) => Promise<boolean>)(route({ roles: ['ADMIN'] }), state('/'), data),
    );

    expect(resultado).toBe(true);
  });

  it('rolesGuard redirige a /no-autorizado sin el rol requerido', async () => {
    const data = guardData({ grantedRoles: { realmRoles: ['recepcionista'] } });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'createUrlTree');

    const resultado = await TestBed.runInInjectionContext(() =>
      (rolesGuard as unknown as (
        r: ActivatedRouteSnapshot,
        s: RouterStateSnapshot,
        d: GuardData,
      ) => unknown)(route({ roles: ['ADMIN'] }), state('/reportes'), data),
    );

    expect(navegar).toHaveBeenCalledWith(['/no-autorizado']);
    expect(resultado).toBeTruthy();
  });
});
