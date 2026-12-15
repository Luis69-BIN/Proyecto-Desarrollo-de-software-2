import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { HabitacionesFacade } from '../../core/facades/habitaciones.facade';
import { ToastService } from '../../core/services/toast.service';
import { HabitacionResponse } from '../../core/models';
import { HabitacionesComponent } from './habitaciones';

const HABITACION: HabitacionResponse = {
  id: 1,
  numero: '101',
  tipo: 'DOBLE',
  precioPorNoche: 120.5,
  estado: 'DISPONIBLE',
};

function facadeMock() {
  return {
    habitaciones: signal<HabitacionResponse[]>([HABITACION]),
    cargando: signal(false),
    error: signal(''),
    accionando: signal<number | null>(null),
    filtroEstado: signal(''),
    disponibles: signal(1),
    cargar: vi.fn(),
    cambiarFiltro: vi.fn(),
    cambiarEstado: vi.fn(),
    eliminar: vi.fn(),
  };
}

describe('HabitacionesComponent', () => {
  let facade: ReturnType<typeof facadeMock>;
  let toast: { exito: ReturnType<typeof vi.fn> };
  let auth: { esAdmin: boolean };

  beforeEach(() => {
    facade = facadeMock();
    toast = { exito: vi.fn() };
    auth = { esAdmin: true };
    TestBed.configureTestingModule({
      providers: [
        { provide: HabitacionesFacade, useValue: facade },
        { provide: ToastService, useValue: toast },
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(HabitacionesComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('carga las habitaciones al iniciar', () => {
    crear();

    expect(facade.cargar).toHaveBeenCalled();
  });

  it('delega filtros y cambio de estado', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.cargar();
    componente.cambiarFiltro('OCUPADA');
    componente.cambiarEstado(HABITACION, 'LIMPIEZA');

    expect(facade.cargar).toHaveBeenCalledTimes(2);
    expect(facade.cambiarFiltro).toHaveBeenCalledWith('OCUPADA');
    expect(facade.cambiarEstado).toHaveBeenCalledWith(HABITACION, 'LIMPIEZA');
  });

  it('abre y cierra el formulario', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.crear();
    expect(componente.formAbierto()).toBe(true);
    expect(componente.formHabitacion()).toBeNull();

    componente.editar(HABITACION);
    expect(componente.formHabitacion()).toEqual(HABITACION);

    componente.cerrarFormulario();
    expect(componente.formAbierto()).toBe(false);
    expect(componente.formHabitacion()).toBeNull();
  });

  it('notifica al guardar una habitación nueva o editada', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.alGuardar(HABITACION);
    expect(toast.exito).toHaveBeenCalledWith('Habitación 101 creada.');

    componente.editar(HABITACION);
    componente.alGuardar(HABITACION);
    expect(toast.exito).toHaveBeenCalledWith('Habitación 101 actualizada.');
  });

  it('pide confirmación antes de eliminar', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);

    componente.eliminar(HABITACION);
    expect(facade.eliminar).toHaveBeenCalledWith(HABITACION);

    confirmar.mockReturnValue(false);
    componente.eliminar(HABITACION);
    expect(facade.eliminar).toHaveBeenCalledTimes(1);
  });

  it('asigna severidad e ícono según estado y tipo de habitación', () => {
    const componente = crear().componentInstance;

    expect(componente.severidadHabitacion('DISPONIBLE')).toBe('success');
    expect(componente.severidadHabitacion('OCUPADA')).toBe('danger');
    expect(componente.severidadHabitacion('LIMPIEZA')).toBe('info');
    expect(componente.severidadHabitacion('MANTENIMIENTO')).toBe('warn');

    expect(componente.iconoTipo('PERSONAL')).toBe('pi pi-user');
    expect(componente.iconoTipo('DOBLE')).toBe('pi pi-users');
    expect(componente.iconoTipo('MATRIMONIAL')).toBe('pi pi-heart');

    componente.cambiarFiltro(null);
    expect(facade.cambiarFiltro).toHaveBeenCalledWith('');
    componente.cambiarEstado(HABITACION, null);
    expect(facade.cambiarEstado).not.toHaveBeenCalled();
  });
});
