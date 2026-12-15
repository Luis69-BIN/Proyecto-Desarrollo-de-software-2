import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { ReporteService } from '../services/reporte.service';
import { ToastService } from '../services/toast.service';
import { ReporteOcupacionResponse } from '../models';
import { ReportesFacade } from './reportes.facade';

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

describe('ReportesFacade', () => {
  let facade: ReportesFacade;
  let api: {
    calcular: ReturnType<typeof vi.fn>;
    descargarPdf: ReturnType<typeof vi.fn>;
  };
  let toast: {
    exito: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };
  let createObjectURL: ReturnType<typeof vi.fn>;
  let revokeObjectURL: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    api = {
      calcular: vi.fn().mockReturnValue(of(REPORTE)),
      descargarPdf: vi
        .fn()
        .mockReturnValue(of({ blob: new Blob(['x']), nombre: 'reporte.pdf' })),
    };
    toast = { exito: vi.fn(), error: vi.fn(), info: vi.fn() };
    createObjectURL = vi.fn(() => 'blob:demo');
    revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectURL, configurable: true });

    TestBed.configureTestingModule({
      providers: [
        { provide: ReporteService, useValue: api },
        { provide: ToastService, useValue: toast },
      ],
    });
    facade = TestBed.inject(ReportesFacade);
  });

  it('inicializa el periodo en el mes actual', () => {
    expect(facade.fechaInicio()).toMatch(/^\d{4}-\d{2}-01$/);
    expect(facade.fechaFin()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('cambia las fechas y calcula los días del periodo', () => {
    facade.cambiarInicio('2026-03-01');
    facade.cambiarFin('2026-03-05');

    expect(facade.diasPeriodo()).toBe(5);
  });

  it('devuelve cero días con fechas inválidas o invertidas', () => {
    facade.cambiarInicio('');
    expect(facade.diasPeriodo()).toBe(0);

    facade.cambiarInicio('2026-03-10');
    facade.cambiarFin('2026-03-01');
    expect(facade.diasPeriodo()).toBe(0);
  });

  it('exige ambas fechas antes de calcular', () => {
    facade.cambiarInicio('');

    facade.calcular();

    expect(facade.error()).toContain('Selecciona el rango');
    expect(api.calcular).not.toHaveBeenCalled();
  });

  it('rechaza un rango invertido', () => {
    facade.cambiarInicio('2026-03-10');
    facade.cambiarFin('2026-03-01');

    facade.calcular();

    expect(facade.error()).toContain('igual o posterior');
    expect(api.calcular).not.toHaveBeenCalled();
  });

  it('calcula el reporte correctamente', () => {
    facade.cambiarInicio('2026-01-01');
    facade.cambiarFin('2026-01-31');

    facade.calcular();

    expect(facade.reporte()).toEqual(REPORTE);
    expect(facade.cargando()).toBe(false);
  });

  it('registra el error de cálculo', () => {
    facade.cambiarInicio('2026-01-01');
    facade.cambiarFin('2026-01-31');
    api.calcular.mockReturnValue(throwError(() => new Error('boom')));

    facade.calcular();

    expect(facade.cargando()).toBe(false);
    expect(facade.error()).toContain('No se pudo generar');
  });

  it('avisa si se descarga sin calcular', () => {
    facade.descargar();

    expect(toast.info).toHaveBeenCalledWith('Calcula el reporte antes de descargarlo.');
    expect(api.descargarPdf).not.toHaveBeenCalled();
  });

  it('descarga el PDF y crea el enlace temporal', () => {
    facade.cambiarInicio('2026-01-01');
    facade.cambiarFin('2026-01-31');
    facade.calcular();
    const click = vi.fn();
    const originalCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const elemento = originalCreate(tag) as HTMLAnchorElement;
      if (tag === 'a') {
        elemento.click = click;
      }
      return elemento;
    });

    facade.descargar();

    expect(click).toHaveBeenCalled();
    expect(createObjectURL).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalled();
    expect(toast.exito).toHaveBeenCalledWith('Reporte PDF descargado.');
    expect(facade.descargando()).toBe(false);
  });

  it('registra el error de descarga', () => {
    facade.calcular();
    api.descargarPdf.mockReturnValue(throwError(() => new Error('boom')));

    facade.descargar();

    expect(facade.descargando()).toBe(false);
    expect(toast.error).toHaveBeenCalled();
  });
});
