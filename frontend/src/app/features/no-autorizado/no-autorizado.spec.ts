import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { NoAutorizadoComponent } from './no-autorizado';

describe('NoAutorizadoComponent', () => {
  it('muestra los roles y permite cerrar sesión', () => {
    const auth = {
      username: 'aperez',
      roles: ['RECEPCIONISTA'],
      logout: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    const fixture = TestBed.createComponent(NoAutorizadoComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('aperez');
    expect(fixture.nativeElement.textContent).toContain('RECEPCIONISTA');

    const botones = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const botonSalir = botones.find((b) => b.textContent.includes('Cerrar sesión'));
    botonSalir?.click();

    expect(auth.logout).toHaveBeenCalled();
  });

  it('muestra SIN ROLES cuando no hay roles', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { username: 'x', roles: [], logout: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(NoAutorizadoComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('SIN ROLES');
  });
});
