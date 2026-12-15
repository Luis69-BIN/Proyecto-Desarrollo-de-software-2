import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../core/auth/auth.service';
import { ShellComponent } from './shell';

function authMock(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    nombre: 'Ana Pérez',
    username: 'aperez',
    esAdmin: true,
    tieneRol: vi.fn((rol: string) => rol === 'ADMIN'),
    logout: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('ShellComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  function crear(auth = authMock()) {
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: auth }] });
    const fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
    return { fixture, auth };
  }

  it('muestra los módulos permitidos para un administrador', () => {
    const { fixture } = crear();

    expect(fixture.componentInstance.visibles().map((i) => i.etiqueta)).toContain('Reportes');
    expect(fixture.componentInstance.rolPrincipal()).toBe('Administrador');
    expect(fixture.componentInstance.inicial()).toBe('A');
  });

  it('oculta reportes a un recepcionista', () => {
    const { fixture } = crear(
      authMock({ nombre: '', esAdmin: false, tieneRol: vi.fn(() => false) }),
    );

    expect(fixture.componentInstance.visibles().map((i) => i.etiqueta)).not.toContain('Reportes');
    expect(fixture.componentInstance.rolPrincipal()).toBe('Recepcionista');
    expect(fixture.componentInstance.inicial()).toBe('?');
  });

  it('alterna y cierra el sidebar', () => {
    const { fixture } = crear();
    const componente = fixture.componentInstance;

    expect(componente.sidebarAbierto()).toBe(false);
    componente.alternarSidebar();
    expect(componente.sidebarAbierto()).toBe(true);
    componente.cerrarSidebar();
    expect(componente.sidebarAbierto()).toBe(false);
  });

  it('cierra sesión', () => {
    const { fixture, auth } = crear();

    fixture.componentInstance.salir();

    expect(auth.logout).toHaveBeenCalled();
  });

  it('formatea la fecha actual', () => {
    const { fixture } = crear();

    expect(fixture.componentInstance.fechaHoy).toMatch(/\d{2}\/\d{2}\/\d{4}/);
  });

  it('asigna severidad dorada al rol ADMIN', () => {
    const { fixture } = crear();

    expect(fixture.componentInstance.severidadRol()).toBe('warn');
  });

  it('asigna severidad verde al rol RECEPCIONISTA', () => {
    const { fixture } = crear(
      authMock({ nombre: 'Recepcionista', esAdmin: false, tieneRol: vi.fn(() => false) }),
    );

    expect(fixture.componentInstance.severidadRol()).toBe('success');
  });
});
