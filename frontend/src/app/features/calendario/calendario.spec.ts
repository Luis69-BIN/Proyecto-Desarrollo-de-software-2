import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarioFacade } from '../../core/facades/calendario.facade';
import { ToastService } from '../../core/services/toast.service';
import { HabitacionResponse, ReservaResponse } from '../../core/models';
import { CalendarioComponent } from './calendario';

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

function facadeMock() {
  return {
    desde: signal('2026-06-01'),
    hasta: signal('2026-06-15'),
    dias: signal(['2026-06-01', '2026-06-02']),
    habitaciones: signal<HabitacionResponse[]>([HABITACION]),
    reservas: signal<ReservaResponse[]>([RESERVA]),
    cargando: signal(false),
    error: signal(''),
    accionando: signal(false),
    ocupadasHoy: signal(1),
    cargar: vi.fn(),
    rangoTexto: vi.fn(() => 'Junio'),
    moverRango: vi.fn(),
    irHoy: vi.fn(),
    segmentos: vi.fn(() => []),
    confirmar: vi.fn(),
    checkIn: vi.fn(),
    checkOut: vi.fn(),
    cancelar: vi.fn(),
  };
}

describe('CalendarioComponent', () => {
  let facade: ReturnType<typeof facadeMock>;
  let toast: { exito: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    facade = facadeMock();
    toast = { exito: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: CalendarioFacade, useValue: facade },
        { provide: ToastService, useValue: toast },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(CalendarioComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('carga el calendario al iniciar', () => {
    crear();

    expect(facade.cargar).toHaveBeenCalled();
  });

  it('delega la navegación del rango', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(componente.rangoTexto()).toBe('Junio');
    componente.cargar();
    componente.moverRango(7);
    componente.irHoy();
    componente.segmentos(1);

    expect(facade.cargar).toHaveBeenCalledTimes(2);
    expect(facade.moverRango).toHaveBeenCalledWith(7);
    expect(facade.irHoy).toHaveBeenCalled();
    expect(facade.segmentos).toHaveBeenCalledWith(1);
  });

  it('abre y cierra el formulario de reserva', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.nuevaReserva(1, '2026-06-02');
    expect(componente.formAbierto()).toBe(true);
    expect(componente.formHabitacion()).toBe(1);
    expect(componente.formFecha()).toBe('2026-06-02');

    componente.nuevaReservaLibre();
    expect(componente.formHabitacion()).toBeNull();

    componente.editarReserva(RESERVA);
    expect(componente.formReserva()).toEqual(RESERVA);

    componente.cerrarFormulario();
    expect(componente.formAbierto()).toBe(false);
    expect(componente.formReserva()).toBeNull();
  });

  it('abre y cierra el detalle de una reserva', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.abrirDetalle(RESERVA);
    expect(componente.detalle()).toEqual(RESERVA);

    componente.confirmar(RESERVA);
    expect(componente.detalle()).toBeNull();
    expect(facade.confirmar).toHaveBeenCalledWith(RESERVA);

    componente.abrirDetalle(RESERVA);
    componente.checkIn(RESERVA);
    expect(facade.checkIn).toHaveBeenCalledWith(RESERVA);
  });

  it('notifica al guardar una reserva nueva o editada', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.alGuardarReserva(RESERVA);
    expect(toast.exito).toHaveBeenCalledWith('Reserva #10 registrada.');

    componente.editarReserva(RESERVA);
    componente.alGuardarReserva(RESERVA);
    expect(toast.exito).toHaveBeenCalledWith('Reserva actualizada.');
  });

  it('pide confirmación para check-out y cancelación', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);

    componente.checkOut(RESERVA);
    componente.cancelar(RESERVA);

    expect(facade.checkOut).toHaveBeenCalledWith(RESERVA);
    expect(facade.cancelar).toHaveBeenCalledWith(RESERVA);

    confirmar.mockReturnValue(false);
    componente.checkOut(RESERVA);
    componente.cancelar(RESERVA);
    expect(facade.checkOut).toHaveBeenCalledTimes(1);
    expect(facade.cancelar).toHaveBeenCalledTimes(1);
  });

  it('asigna severidades de tag según estado de reserva y habitación', () => {
    const componente = crear().componentInstance;

    expect(componente.severidadReserva('CONFIRMADA')).toBe('success');
    expect(componente.severidadReserva('PENDIENTE_PAGO')).toBe('warn');
    expect(componente.severidadReserva('CHECK_IN')).toBe('info');
    expect(componente.severidadReserva('CHECK_OUT')).toBe('secondary');
    expect(componente.severidadReserva('CANCELADA')).toBe('danger');

    expect(componente.severidadHabitacion('DISPONIBLE')).toBe('success');
    expect(componente.severidadHabitacion('OCUPADA')).toBe('danger');
    expect(componente.severidadHabitacion('LIMPIEZA')).toBe('info');
    expect(componente.severidadHabitacion('MANTENIMIENTO')).toBe('warn');
  });
});
