import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { HabitacionesFacade } from '../../core/facades/habitaciones.facade';
import { ReportesFacade } from '../../core/facades/reportes.facade';
import { ReservasFacade } from '../../core/facades/reservas.facade';
import { HabitacionResponse, ReservaResponse } from '../../core/models';
import { todayIso } from '../../core/date.util';
import { DashboardAdminComponent } from './dashboard-admin';

const HOY = todayIso();

const HABITACION: HabitacionResponse = {
  id: 1,
  numero: '101',
  tipo: 'DOBLE',
  precioPorNoche: 120.5,
  estado: 'DISPONIBLE',
};

function reservaParcial(overrides: Partial<ReservaResponse>): ReservaResponse {
  return {
    id: 10,
    habitacion: { id: 1, numero: '101', tipo: 'DOBLE', precioPorNoche: 120.5 },
    huesped: { id: 2, nombreCompleto: 'Ana Torres', dni: '12345678' },
    fechaInicio: HOY,
    fechaFin: HOY,
    noches: 2,
    estado: 'CONFIRMADA',
    precioPorNoche: 120.5,
    total: 241,
    ...overrides,
  };
}

describe('DashboardAdminComponent', () => {
  let reportes: {
    reporte: ReturnType<typeof signal<unknown>>;
    cargando: ReturnType<typeof signal<boolean>>;
    calcular: ReturnType<typeof vi.fn>;
  };
  let reservas: {
    reservas: ReturnType<typeof signal<ReservaResponse[]>>;
    cargando: ReturnType<typeof signal<boolean>>;
    cargar: ReturnType<typeof vi.fn>;
  };
  let habitaciones: {
    habitaciones: ReturnType<typeof signal<HabitacionResponse[]>>;
    cargando: ReturnType<typeof signal<boolean>>;
    cargar: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    reportes = {
      reporte: signal({
        fechaInicio: HOY,
        fechaFin: HOY,
        totalHabitaciones: 1,
        nochesDisponibles: 30,
        nochesOcupadas: 6,
        porcentajeOcupacion: 20,
        ingresosTotales: 450,
        detalles: [],
        generadoEn: HOY,
        generadoPor: 'admin',
      }),
      cargando: signal(false),
      calcular: vi.fn(),
    };
    reservas = {
      reservas: signal([
        reservaParcial({ id: 10, estado: 'CHECK_IN' }),
        reservaParcial({ id: 11, estado: 'CONFIRMADA', huesped: { id: 3, nombreCompleto: 'Luis Vega', dni: '87654321' } }),
        reservaParcial({ id: 12, estado: 'CANCELADA', fechaInicio: HOY }),
      ]),
      cargando: signal(false),
      cargar: vi.fn(),
    };
    habitaciones = {
      habitaciones: signal([HABITACION]),
      cargando: signal(false),
      cargar: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ReportesFacade, useValue: reportes },
        { provide: ReservasFacade, useValue: reservas },
        { provide: HabitacionesFacade, useValue: habitaciones },
        { provide: AuthService, useValue: { nombre: 'Admin', esAdmin: true } },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(DashboardAdminComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('carga reporte, reservas y habitaciones al iniciar', () => {
    crear();

    expect(reportes.calcular).toHaveBeenCalled();
    expect(reservas.cargar).toHaveBeenCalled();
    expect(habitaciones.cargar).toHaveBeenCalled();
  });

  it('muestra KPIs reales, próximas llegadas y accesos rápidos', () => {
    const fixture = crear();
    const texto = fixture.nativeElement.textContent ?? '';

    expect(texto).toContain('Panel del Administrador');
    expect(texto).toContain('Ocupación del mes');
    expect(texto).toContain('20.0%');
    expect(texto).toContain('S/ 450.00');
    expect(texto).toContain('Habitaciones disponibles');
    expect(texto).toContain('Huéspedes en casa');
    expect(texto).toContain('Próximas llegadas');
    expect(texto).toContain('Luis Vega');
    expect(texto).toContain('Habitaciones por estado');
    expect(texto).toContain('Accesos rápidos');
  });

  it('filtra canceladas y ordena las próximas llegadas', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(componente.proximasLlegadas().map((r) => r.id)).toEqual([11]);
    expect(componente.llegadasHoy()).toBe(2);
    expect(componente.enCasa()).toBe(1);
    expect(componente.conteoPorEstado()).toHaveLength(4);
  });

  it('asigna severidades y recarga con el botón Actualizar', () => {
    const fixture = crear();
    const componente = fixture.componentInstance;

    expect(componente.severidadReserva('CONFIRMADA')).toBe('success');
    expect(componente.severidadReserva('PENDIENTE_PAGO')).toBe('warn');
    expect(componente.severidadReserva('CHECK_IN')).toBe('info');
    expect(componente.severidadReserva('CHECK_OUT')).toBe('secondary');
    expect(componente.severidadReserva('CANCELADA')).toBe('danger');
    expect(componente.severidadHabitacion('DISPONIBLE')).toBe('success');
    expect(componente.severidadHabitacion('OCUPADA')).toBe('danger');
    expect(componente.severidadHabitacion('LIMPIEZA')).toBe('info');
    expect(componente.severidadHabitacion('MANTENIMIENTO')).toBe('warn');
    expect(componente.salidasHoy()).toBe(2);
    expect(componente.ocupacionMes()).toBe(20);
    expect(componente.ingresosMes()).toBe(450);

    componente.actualizar();
    expect(reportes.calcular).toHaveBeenCalledTimes(2);
    expect(reservas.cargar).toHaveBeenCalledTimes(2);
    expect(habitaciones.cargar).toHaveBeenCalledTimes(2);
  });
});
