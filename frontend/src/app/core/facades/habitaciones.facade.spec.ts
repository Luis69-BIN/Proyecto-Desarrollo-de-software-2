import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { HabitacionService } from '../services/habitacion.service';
import { ToastService } from '../services/toast.service';
import { HabitacionResponse } from '../models';
import { HabitacionesFacade } from './habitaciones.facade';

const HABITACION: HabitacionResponse = {
  id: 1,
  numero: '101',
  tipo: 'DOBLE',
  precioPorNoche: 120.5,
  estado: 'DISPONIBLE',
};

describe('HabitacionesFacade', () => {
  let facade: HabitacionesFacade;
  let api: {
    listar: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    cambiarEstado: ReturnType<typeof vi.fn>;
    eliminar: ReturnType<typeof vi.fn>;
  };
  let toast: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = {
      listar: vi.fn().mockReturnValue(of([HABITACION])),
      crear: vi.fn().mockReturnValue(of(HABITACION)),
      actualizar: vi.fn().mockReturnValue(of(HABITACION)),
      cambiarEstado: vi.fn().mockReturnValue(of(HABITACION)),
      eliminar: vi.fn().mockReturnValue(of(undefined)),
    };
    toast = { exito: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: HabitacionService, useValue: api },
        { provide: ToastService, useValue: toast },
      ],
    });
    facade = TestBed.inject(HabitacionesFacade);
  });

  it('carga las habitaciones y apaga la carga', () => {
    facade.cargar();

    expect(api.listar).toHaveBeenCalledWith(undefined);
    expect(facade.habitaciones()).toHaveLength(1);
    expect(facade.cargando()).toBe(false);
  });

  it('pasa el filtro de estado al servicio', () => {
    facade.filtroEstado.set('OCUPADA');
    facade.cargar();

    expect(api.listar).toHaveBeenCalledWith('OCUPADA');
  });

  it('registra el error de carga y apaga la carga', () => {
    api.listar.mockReturnValue(throwError(() => new Error('boom')));

    facade.cargar();

    expect(facade.cargando()).toBe(false);
    expect(facade.error()).toContain('No se pudieron cargar');
  });

  it('cuenta las habitaciones disponibles', () => {
    facade.habitaciones.set([
      HABITACION,
      { ...HABITACION, id: 2, estado: 'OCUPADA' },
      { ...HABITACION, id: 3, estado: 'DISPONIBLE' },
    ]);

    expect(facade.disponibles()).toBe(2);
  });

  it('delega crear y actualizar al servicio', () => {
    facade.crear({ numero: '101', tipo: 'DOBLE', precioPorNoche: 1, estado: 'DISPONIBLE' });
    facade.actualizar(1, { numero: '101', tipo: 'DOBLE', precioPorNoche: 1, estado: 'DISPONIBLE' });

    expect(api.crear).toHaveBeenCalled();
    expect(api.actualizar).toHaveBeenCalled();
  });

  it('cambiarFiltro actualiza y recarga', () => {
    facade.cambiarFiltro('LIMPIEZA');

    expect(facade.filtroEstado()).toBe('LIMPIEZA');
    expect(api.listar).toHaveBeenCalledWith('LIMPIEZA');
  });

  it('no hace nada si el estado es el mismo', () => {
    facade.cambiarEstado(HABITACION, 'DISPONIBLE');

    expect(api.cambiarEstado).not.toHaveBeenCalled();
  });

  it('cambia el estado y actualiza la lista', () => {
    facade.habitaciones.set([HABITACION]);
    api.cambiarEstado.mockReturnValue(of({ ...HABITACION, estado: 'LIMPIEZA' }));

    facade.cambiarEstado(HABITACION, 'LIMPIEZA');

    expect(facade.habitaciones()[0].estado).toBe('LIMPIEZA');
    expect(facade.accionando()).toBeNull();
    expect(toast.exito).toHaveBeenCalled();
  });

  it('muestra el error y recarga si falla el cambio de estado', () => {
    api.cambiarEstado.mockReturnValue(throwError(() => new Error('boom')));

    facade.cambiarEstado(HABITACION, 'LIMPIEZA');

    expect(facade.accionando()).toBeNull();
    expect(toast.error).toHaveBeenCalled();
    expect(api.listar).toHaveBeenCalled();
  });

  it('elimina una habitación de la lista', () => {
    facade.habitaciones.set([HABITACION]);

    facade.eliminar(HABITACION);

    expect(facade.habitaciones()).toHaveLength(0);
    expect(toast.exito).toHaveBeenCalledWith('Habitación 101 eliminada.');
  });

  it('muestra el error si falla la eliminación', () => {
    api.eliminar.mockReturnValue(throwError(() => new Error('boom')));

    facade.eliminar(HABITACION);

    expect(facade.accionando()).toBeNull();
    expect(toast.error).toHaveBeenCalled();
  });
});
