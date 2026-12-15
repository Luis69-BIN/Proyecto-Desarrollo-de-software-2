import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { HabitacionService } from '../services/habitacion.service';
import { HuespedService } from '../services/huesped.service';
import { ReservaService } from '../services/reserva.service';
import { ToastService } from '../services/toast.service';
import { HabitacionResponse, ReservaResponse } from '../models';
import { ReservasFacade } from './reservas.facade';

const RESERVA: ReservaResponse = {
  id: 10,
  habitacion: { id: 1, numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5 },
  huesped: { id: 2, nombreCompleto: 'Ana', dni: '12345678' },
  fechaInicio: '2026-06-01',
  fechaFin: '2026-06-04',
  noches: 3,
  estado: 'CONFIRMADA',
  precioPorNoche: 120.5,
  total: 361.5,
};

const HABITACION: HabitacionResponse = {
  id: 1,
  numero: '101',
  tipo: 'DOBLE',
  precioPorNoche: 120.5,
  estado: 'DISPONIBLE',
};

describe('ReservasFacade', () => {
  let facade: ReservasFacade;
  let reservaApi: {
    listar: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    confirmar: ReturnType<typeof vi.fn>;
    checkIn: ReturnType<typeof vi.fn>;
    checkOut: ReturnType<typeof vi.fn>;
    cancelar: ReturnType<typeof vi.fn>;
  };
  let habitacionApi: {
    listar: ReturnType<typeof vi.fn>;
    disponibles: ReturnType<typeof vi.fn>;
  };
  let huespedApi: { listar: ReturnType<typeof vi.fn> };
  let toast: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    reservaApi = {
      listar: vi.fn().mockReturnValue(of([RESERVA])),
      crear: vi.fn().mockReturnValue(of(RESERVA)),
      actualizar: vi.fn().mockReturnValue(of(RESERVA)),
      confirmar: vi.fn().mockReturnValue(of(RESERVA)),
      checkIn: vi.fn().mockReturnValue(of(RESERVA)),
      checkOut: vi.fn().mockReturnValue(of(RESERVA)),
      cancelar: vi.fn().mockReturnValue(of(RESERVA)),
    };
    habitacionApi = {
      listar: vi.fn().mockReturnValue(of([HABITACION])),
      disponibles: vi.fn().mockReturnValue(of([HABITACION])),
    };
    huespedApi = { listar: vi.fn().mockReturnValue(of([{ id: 2 }])) };
    toast = { exito: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: ReservaService, useValue: reservaApi },
        { provide: HabitacionService, useValue: habitacionApi },
        { provide: HuespedService, useValue: huespedApi },
        { provide: ToastService, useValue: toast },
      ],
    });
    facade = TestBed.inject(ReservasFacade);
  });

  it('carga las reservas con filtros', () => {
    facade.filtroEstado.set('CONFIRMADA');
    facade.filtroHabitacion.set(1);

    facade.cargar();

    expect(reservaApi.listar).toHaveBeenCalledWith({ estado: 'CONFIRMADA', habitacionId: 1 });
    expect(facade.reservas()).toHaveLength(1);
    expect(facade.cargando()).toBe(false);
  });

  it('registra el error de carga', () => {
    reservaApi.listar.mockReturnValue(throwError(() => new Error('boom')));

    facade.cargar();

    expect(facade.cargando()).toBe(false);
    expect(facade.error()).toContain('No se pudieron cargar');
  });

  it('carga el catálogo de habitaciones y tolera errores', () => {
    facade.cargarHabitaciones();
    expect(facade.habitaciones()).toHaveLength(1);

    habitacionApi.listar.mockReturnValue(throwError(() => new Error('boom')));
    facade.cargarHabitaciones();
    expect(facade.habitaciones()).toEqual([]);
  });

  it('expone los observables del formulario', () => {
    facade.listarHabitaciones().subscribe((h) => expect(h).toHaveLength(1));
    facade.habitacionesDisponibles('2026-06-01', '2026-06-04').subscribe((h) => expect(h).toHaveLength(1));
    facade.listarHuespedes().subscribe((h) => expect(h).toHaveLength(1));
    facade.crear({} as never).subscribe();
    facade.actualizar(10, {} as never).subscribe();

    expect(habitacionApi.disponibles).toHaveBeenCalledWith('2026-06-01', '2026-06-04');
    expect(reservaApi.crear).toHaveBeenCalled();
    expect(reservaApi.actualizar).toHaveBeenCalled();
  });

  it('actualiza y limpia los filtros', () => {
    facade.cambiarFiltroEstado('CANCELADA');
    expect(facade.filtroEstado()).toBe('CANCELADA');

    facade.cambiarFiltroHabitacion('2');
    expect(facade.filtroHabitacion()).toBe(2);

    facade.cambiarFiltroHabitacion('x');
    expect(facade.filtroHabitacion()).toBe(0);

    facade.limpiarFiltros();
    expect(facade.filtroEstado()).toBe('');
    expect(facade.filtroHabitacion()).toBe(0);
  });

  it('solo las reservas confirmadas o pendientes son editables', () => {
    expect(facade.editable(RESERVA)).toBe(true);
    expect(facade.editable({ ...RESERVA, estado: 'PENDIENTE_PAGO' })).toBe(true);
    expect(facade.editable({ ...RESERVA, estado: 'CHECK_IN' })).toBe(false);
    expect(facade.editable({ ...RESERVA, estado: 'CANCELADA' })).toBe(false);
  });

  it('ejecuta acciones exitosas y recarga', () => {
    facade.confirmar(RESERVA);
    facade.checkIn(RESERVA);
    facade.checkOut(RESERVA);
    facade.cancelar(RESERVA);

    expect(reservaApi.confirmar).toHaveBeenCalledWith(10);
    expect(reservaApi.checkIn).toHaveBeenCalledWith(10);
    expect(reservaApi.checkOut).toHaveBeenCalledWith(10);
    expect(reservaApi.cancelar).toHaveBeenCalledWith(10);
    expect(toast.exito).toHaveBeenCalledTimes(4);
    expect(facade.accionando()).toBeNull();
  });

  it('registra el error de una acción', () => {
    reservaApi.cancelar.mockReturnValue(throwError(() => new Error('boom')));

    facade.cancelar(RESERVA);

    expect(facade.accionando()).toBeNull();
    expect(toast.error).toHaveBeenCalled();
  });
});
