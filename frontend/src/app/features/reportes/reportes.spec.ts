import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReportesFacade } from '../../core/facades/reportes.facade';
import { ReporteOcupacionResponse } from '../../core/models';
import { ReportesComponent } from './reportes';

const REPORTE: ReporteOcupacionResponse = {
  fechaInicio: '2026-01-01',
  fechaFin: '2026-01-31',
  totalHabitaciones: 3,
  nochesDisponibles: 90,
  nochesOcupadas: 30,
  porcentajeOcupacion: 33.33,
  ingresosTotales: 1500,
  detalles: [],
  generadoEn: '2026-02-01T10:00:00',
  generadoPor: 'admin',
};

function facadeMock() {
  return {
    fechaInicio: signal('2026-01-01'),
    fechaFin: signal('2026-01-31'),
    reporte: signal<ReporteOcupacionResponse | null>(REPORTE),
    cargando: signal(false),
    descargando: signal(false),
    error: signal(''),
    calcular: vi.fn(),
    cambiarInicio: vi.fn(),
    cambiarFin: vi.fn(),
    diasPeriodo: vi.fn(() => 31),
    descargar: vi.fn(),
  };
}

describe('ReportesComponent', () => {
  let facade: ReturnType<typeof facadeMock>;

  beforeEach(() => {
    facade = facadeMock();
    TestBed.configureTestingModule({
      providers: [{ provide: ReportesFacade, useValue: facade }],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(ReportesComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('calcula el reporte al iniciar', () => {
    crear();

    expect(facade.calcular).toHaveBeenCalled();
  });

  it('delega el cambio de fechas', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.cambiarInicio('2026-02-01');
    componente.cambiarFin('2026-02-28');

    expect(facade.cambiarInicio).toHaveBeenCalledWith('2026-02-01');
    expect(facade.cambiarFin).toHaveBeenCalledWith('2026-02-28');
  });

  it('delega el cálculo, los días y la descarga', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    componente.calcular();
    expect(facade.calcular).toHaveBeenCalledTimes(2);
    expect(componente.diasPeriodo()).toBe(31);

    componente.descargar();
    expect(facade.descargar).toHaveBeenCalled();
  });

  it('convierte las fechas del DatePicker a ISO y viceversa', () => {
    const componente = crear().componentInstance;

    expect(componente.inicioDate()?.getFullYear()).toBe(2026);
    expect(componente.inicioDate()?.getMonth()).toBe(0);
    expect(componente.finDate()?.getDate()).toBe(31);

    componente.alCambiarInicio(new Date(2026, 1, 3, 12));
    expect(facade.cambiarInicio).toHaveBeenCalledWith('2026-02-03');

    componente.alCambiarFin(null);
    expect(facade.cambiarFin).toHaveBeenCalledWith('');
  });

  it('asigna severidad de tag según el estado de la reserva', () => {
    const componente = crear().componentInstance;

    expect(componente.severidadReserva('CONFIRMADA')).toBe('success');
    expect(componente.severidadReserva('PENDIENTE_PAGO')).toBe('warn');
    expect(componente.severidadReserva('CHECK_IN')).toBe('info');
    expect(componente.severidadReserva('CHECK_OUT')).toBe('secondary');
    expect(componente.severidadReserva('CANCELADA')).toBe('danger');
  });
});
