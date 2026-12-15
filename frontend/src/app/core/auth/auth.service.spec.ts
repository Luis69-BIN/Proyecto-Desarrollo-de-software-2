import { TestBed } from '@angular/core/testing';
import Keycloak from 'keycloak-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';

interface KeycloakMock {
  authenticated: boolean;
  tokenParsed: Record<string, unknown> | undefined;
  login: ReturnType<typeof vi.fn>;
  logout: ReturnType<typeof vi.fn>;
  updateToken: ReturnType<typeof vi.fn>;
}

describe('AuthService', () => {
  let keycloak: KeycloakMock;
  let service: AuthService;

  beforeEach(() => {
    keycloak = {
      authenticated: true,
      tokenParsed: {
        preferred_username: 'admin',
        name: 'Administrador',
        email: 'admin@test.com',
        realm_access: { roles: ['admin', 'recepcionista'] },
      },
      login: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
      updateToken: vi.fn().mockResolvedValue(true),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: Keycloak, useValue: keycloak }],
    });
    service = TestBed.inject(AuthService);
  });

  it('expone el estado de autenticación', () => {
    expect(service.autenticado).toBe(true);
    keycloak.authenticated = false;
    expect(service.autenticado).toBe(false);
  });

  it('devuelve usuario, nombre, email y roles del token', () => {
    expect(service.username).toBe('admin');
    expect(service.nombre).toBe('Administrador');
    expect(service.email).toBe('admin@test.com');
    expect(service.roles).toEqual(['ADMIN', 'RECEPCIONISTA']);
    expect(service.esAdmin).toBe(true);
    expect(service.tieneRol('recepcionista')).toBe(true);
    expect(service.tieneRol('otro')).toBe(false);
  });

  it('usa "usuario" y valores vacíos cuando no hay token', () => {
    keycloak.tokenParsed = undefined;

    expect(service.username).toBe('usuario');
    expect(service.nombre).toBe('usuario');
    expect(service.email).toBe('');
    expect(service.roles).toEqual([]);
    expect(service.esAdmin).toBe(false);
  });

  it('construye el nombre con given_name y family_name', () => {
    keycloak.tokenParsed = { given_name: 'Ana', family_name: 'Pérez' };

    expect(service.nombre).toBe('Ana Pérez');
  });

  it('cae al username si el nombre está vacío', () => {
    keycloak.tokenParsed = { preferred_username: 'recepcion', realm_access: {} };

    expect(service.nombre).toBe('recepcion');
    expect(service.roles).toEqual([]);
  });

  it('inicia y cierra sesión', async () => {
    await service.login();
    await service.logout();

    expect(keycloak.login).toHaveBeenCalledWith({ redirectUri: `${window.location.origin}/` });
    expect(keycloak.logout).toHaveBeenCalledWith({ redirectUri: window.location.origin });
  });

  it('renueva el token cuando es necesario', async () => {
    await service.asegurarToken();

    expect(keycloak.updateToken).toHaveBeenCalledWith(30);
    expect(keycloak.login).not.toHaveBeenCalled();
  });

  it('inicia sesión si la renovación falla', async () => {
    keycloak.updateToken.mockRejectedValue(new Error('expirado'));

    await service.asegurarToken();

    expect(keycloak.login).toHaveBeenCalled();
  });
});
