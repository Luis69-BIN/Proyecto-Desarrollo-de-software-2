import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { ReservaService } from '../services/reserva.service';
import { ToastService } from '../services/toast.service';
import { ReservaResponse } from '../models';
import { todayIso } from '../date.util';
import { CalendarioFacade } from './calendario.facade';

const HOY = todayIso();

function reserva(overrides: Partial<ReservaResponse> = {}): ReservaResponse {
  return {
    id: 10,
    habitacion: { id: 1, numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5 },
    huesped: { id: 2, nombreCompleto: 'Ana', dni: '12345678' },
    fechaInicio: HOY,
    fechaFin: HOY,
    noches: 1,
    estado: 'CONFIRMADA',
    precioPorNoche: 120.5,
    total: 120.5,
    ...overrides,
  };
}

function addDaysIso(iso: string, dias: number): string {
  const fecha = new Date(`${iso}T12:00:00`);
  fecha.setDate(fecha.getDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

describe('CalendarioFacade', () => {
  let facade: CalendarioFacade;
  let api: {
    calendario: ReturnType<typeof vi.fn>;
    confirmar: ReturnType<typeof vi.fn>;
    checkIn: ReturnType<typeof vi.fn>;
    checkOut: ReturnType<typeof vi.fn>;
    cancelar: ReturnType<typeof vi.fn>;
  };
  let toast: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = {
      calendario: vi.fn().mockReturnValue(
        of({
          desde: '',
          hasta: '',
          habitaciones: [],
          reservas: [reserva()],
        }),
      ),
      confirmar: vi.fn().mockReturnValue(of(reserva())),
      checkIn: vi.fn().mockReturnValue(of(reserva())),
      checkOut: vi.fn().mockReturnValue(of(reserva())),
      cancelar: vi.fn().mockReturnValue(of(reserva())),
    };
    toast = { exito: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: ReservaService, useValue: api },
        { provide: ToastService, useValue: toast },
      ],
    });
    facade = TestBed.inject(CalendarioFacade);
  });

  it('inicializa un rango de 14 días', () => {
    expect(facade.dias()).toHaveLength(14);
    expect(facade.cargando()).toBe(true);
  });

  it('carga el calendario y guarda habitaciones y reservas', () => {
    facade.cargar();

    expect(api.calendario).toHaveBeenCalledWith(facade.desde(), facade.hasta());
    expect(facade.reservas()).toHaveLength(1);
    expect(facade.cargando()).toBe(false);
  });

  it('registra el error de carga', () => {
    api.calendario.mockReturnValue(throwError(() => new Error('boom')));

    facade.cargar();

    expect(facade.cargando()).toBe(false);
    expect(facade.error()).toContain('No se pudo cargar el calendario');
  });

  it('cuenta las reservas ocupadas hoy con estado activo', () => {
    facade.reservas.set([
      reserva({ id: 1, fechaInicio: HOY, fechaFin: addDaysIso(HOY, 1), estado: 'CONFIRMADA' }),
      reserva({ id: 2, estado: 'CANCELADA', fechaInicio: HOY, fechaFin: addDaysIso(HOY, 1) }),
      reserva({ id: 3, estado: 'PENDIENTE_PAGO', fechaInicio: HOY, fechaFin: addDaysIso(HOY, 1) }),
      reserva({ id: 4, estado: 'CHECK_IN', fechaInicio: HOY, fechaFin: addDaysIso(HOY, 1) }),
    ]);

    expect(facade.ocupadasHoy()).toBe(3);
  });

  it('mueve el rango manteniendo el número de días', () => {
    const antes = facade.desde();
    facade.moverRango(7);

    expect(facade.desde() > antes).toBe(true);
    expect(facade.dias()).toHaveLength(14);
  });

  it('vuelve al rango de hoy', () => {
    facade.moverRango(30);
    facade.irHoy();

    expect(facade.dias()).toHaveLength(14);
    expect(api.calendario).toHaveBeenCalledTimes(2);
  });

  it('calcula los segmentos recortando reservas al rango visible', () => {
    facade.reservas.set([
      reserva({ id: 1, fechaInicio: facade.desde(), fechaFin: facade.hasta() }),
      reserva({ id: 2, fechaInicio: '2000-01-01', fechaFin: '2100-01-01' }),
      reserva({ id: 3, estado: 'CANCELADA' }),
      reserva({ id: 4, habitacion: { id: 9, numero: '9', tipo: 'DOBLE', precioPorNoche: 1 } }),
    ]);

    const segmentos = facade.segmentos(1);

    expect(segmentos).toHaveLength(2);
    expect(segmentos[1].izquierda).toBe(0);
    expect(segmentos[1].ancho).toBe(100);
  });

  it('devuelve segmentos vacíos si no hay días', () => {
    facade.desde.set('2026-01-01');
    facade.hasta.set('2026-01-01');

    expect(facade.segmentos(1)).toEqual([]);
  });

  it('construye el texto del rango', () => {
    expect(facade.rangoTexto()).toBeTruthy();
  });

  it('ejecuta las acciones y recarga', () => {
    facade.confirmar(reserva());
    facade.checkIn(reserva());
    facade.checkOut(reserva());
    facade.cancelar(reserva());

    expect(api.confirmar).toHaveBeenCalledWith(10);
    expect(api.checkIn).toHaveBeenCalledWith(10);
    expect(api.checkOut).toHaveBeenCalledWith(10);
    expect(api.cancelar).toHaveBeenCalledWith(10);
    expect(toast.exito).toHaveBeenCalledTimes(4);
    expect(facade.accionando()).toBe(false);
  });

  it('registra el error de una acción', () => {
    api.cancelar.mockReturnValue(throwError(() => new Error('boom')));

    facade.cancelar(reserva());

    expect(facade.accionando()).toBe(false);
    expect(toast.error).toHaveBeenCalled();
  });
});
