import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReservasFacade } from '../../core/facades/reservas.facade';
import { ToastService } from '../../core/services/toast.service';
import { HabitacionResponse, ReservaResponse } from '../../core/models';
import { ReservasComponent } from './reservas';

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
    reservas: signal<ReservaResponse[]>([RESERVA]),
    habitaciones: signal<HabitacionResponse[]>([HABITACION]),
    cargando: signal(false),
    error: signal(''),
    accionando: signal<number | null>(null),
    filtroEstado: signal(''),
    filtroHabitacion: signal<number>(0),
    cargarHabitaciones: vi.fn(),
    cargar: vi.fn(),
    cambiarFiltroEstado: vi.fn(),
    cambiarFiltroHabitacion: vi.fn(),
    limpiarFiltros: vi.fn(),
    editable: vi.fn(() => true),
    confirmar: vi.fn(),
    checkIn: vi.fn(),
    checkOut: vi.fn(),
    cancelar: vi.fn(),
  };
}

describe('ReservasComponent', () => {
  let facade: ReturnType<typeof facadeMock>;
  let toast: { exito: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    facade = facadeMock();
    toast = { exito: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: ReservasFacade, useValue: facade },
        { provide: ToastService, useValue: toast },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(ReservasComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('carga habitaciones y reservas al iniciar', () => {
    crear();

    expect(facade.cargarHabitaciones).toHaveBeenCalled();
    expect(facade.cargar).toHaveBeenCalled();
  });

  it('delega los filtros y la recarga', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.cargar();
    componente.cambiarEstado('CONFIRMADA');
    componente.cambiarHabitacion('1');
    componente.limpiarFiltros();
    componente.editable(RESERVA);

    expect(facade.cargar).toHaveBeenCalledTimes(2);
    expect(facade.cambiarFiltroEstado).toHaveBeenCalledWith('CONFIRMADA');
    expect(facade.cambiarFiltroHabitacion).toHaveBeenCalledWith('1');
    expect(facade.limpiarFiltros).toHaveBeenCalled();
    expect(facade.editable).toHaveBeenCalledWith(RESERVA);
  });

  it('abre el formulario de creación y edición', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.nuevaReserva();
    expect(componente.formAbierto()).toBe(true);
    expect(componente.formReserva()).toBeNull();

    componente.editar(RESERVA);
    expect(componente.formReserva()).toEqual(RESERVA);

    componente.cerrarFormulario();
    expect(componente.formAbierto()).toBe(false);
    expect(componente.formReserva()).toBeNull();
  });

  it('notifica al guardar una reserva nueva o editada', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.alGuardar(RESERVA);
    expect(toast.exito).toHaveBeenCalledWith('Reserva #10 registrada.');

    componente.editar(RESERVA);
    componente.alGuardar(RESERVA);
    expect(toast.exito).toHaveBeenCalledWith('Reserva actualizada.');
  });

  it('ejecuta confirmar y check-in', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.confirmar(RESERVA);
    componente.checkIn(RESERVA);

    expect(facade.confirmar).toHaveBeenCalledWith(RESERVA);
    expect(facade.checkIn).toHaveBeenCalledWith(RESERVA);
  });

  it('pide confirmación antes de hacer check-out o cancelar', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);

    componente.checkOut(RESERVA);
    componente.cancelar(RESERVA);

    expect(confirmar).toHaveBeenCalledTimes(2);
    expect(facade.checkOut).toHaveBeenCalledWith(RESERVA);
    expect(facade.cancelar).toHaveBeenCalledWith(RESERVA);

    confirmar.mockReturnValue(false);
    componente.checkOut(RESERVA);
    componente.cancelar(RESERVA);
    expect(facade.checkOut).toHaveBeenCalledTimes(1);
    expect(facade.cancelar).toHaveBeenCalledTimes(1);
  });

  it('asigna severidad de tag según el estado de la reserva', () => {
    const componente = crear().componentInstance;

    expect(componente.severidadReserva('CONFIRMADA')).toBe('success');
    expect(componente.severidadReserva('PENDIENTE_PAGO')).toBe('warn');
    expect(componente.severidadReserva('CHECK_IN')).toBe('info');
    expect(componente.severidadReserva('CHECK_OUT')).toBe('secondary');
    expect(componente.severidadReserva('CANCELADA')).toBe('danger');
  });

  it('tolera valores nulos en los filtros de PrimeNG Select', () => {
    const componente = crear().componentInstance;

    componente.cambiarEstado(null);
    componente.cambiarHabitacion(null);

    expect(facade.cambiarFiltroEstado).toHaveBeenCalledWith('');
    expect(facade.cambiarFiltroHabitacion).toHaveBeenCalledWith('0');
  });
});
