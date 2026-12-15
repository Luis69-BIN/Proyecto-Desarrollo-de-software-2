import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { HuespedService } from '../services/huesped.service';
import { ToastService } from '../services/toast.service';
import { HuespedResponse } from '../models';
import { HuespedesFacade } from './huespedes.facade';

const HUESPED: HuespedResponse = {
  id: 2,
  nombreCompleto: 'Ana Pérez',
  dni: '12345678',
  telefono: '987654321',
  lugarProcedencia: 'Cusco',
};

describe('HuespedesFacade', () => {
  let facade: HuespedesFacade;
  let api: {
    listar: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    eliminar: ReturnType<typeof vi.fn>;
  };
  let toast: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.useFakeTimers();
    api = {
      listar: vi.fn().mockReturnValue(of([HUESPED])),
      crear: vi.fn().mockReturnValue(of(HUESPED)),
      actualizar: vi.fn().mockReturnValue(of(HUESPED)),
      eliminar: vi.fn().mockReturnValue(of(undefined)),
    };
    toast = { exito: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: HuespedService, useValue: api },
        { provide: ToastService, useValue: toast },
      ],
    });
    facade = TestBed.inject(HuespedesFacade);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('carga los huéspedes con la búsqueda actual', () => {
    facade.cargar();

    expect(api.listar).toHaveBeenCalledWith('');
    expect(facade.huespedes()).toHaveLength(1);
    expect(facade.cargando()).toBe(false);
  });

  it('registra el error de carga', () => {
    api.listar.mockReturnValue(throwError(() => new Error('boom')));

    facade.cargar();

    expect(facade.error()).toContain('No se pudieron cargar');
    expect(facade.cargando()).toBe(false);
  });

  it('delega crear y actualizar', () => {
    facade.crear({ nombreCompleto: 'Ana', dni: '12345678', telefono: '9', lugarProcedencia: 'Cusco' });
    facade.actualizar(2, {
      nombreCompleto: 'Ana',
      dni: '12345678',
      telefono: '9',
      lugarProcedencia: 'Cusco',
    });

    expect(api.crear).toHaveBeenCalled();
    expect(api.actualizar).toHaveBeenCalled();
  });

  it('debounce de búsqueda de 320 ms', () => {
    facade.buscar('ana');
    expect(api.listar).not.toHaveBeenCalled();

    vi.advanceTimersByTime(320);

    expect(api.listar).toHaveBeenCalledWith('ana');
    expect(facade.busqueda()).toBe('ana');
  });

  it('cancela la búsqueda pendiente anterior y limpia', () => {
    facade.buscar('a');
    facade.buscar('an');
    vi.advanceTimersByTime(320);

    expect(api.listar).toHaveBeenCalledTimes(1);
    expect(api.listar).toHaveBeenCalledWith('an');

    facade.limpiarBusqueda();

    expect(facade.busqueda()).toBe('');
    expect(api.listar).toHaveBeenLastCalledWith('');
  });

  it('elimina un huésped de la lista', () => {
    facade.huespedes.set([HUESPED]);

    facade.eliminar(HUESPED);

    expect(facade.huespedes()).toHaveLength(0);
    expect(toast.exito).toHaveBeenCalledWith('Huésped eliminado.');
  });

  it('muestra el error si falla la eliminación', () => {
    api.eliminar.mockReturnValue(throwError(() => new Error('boom')));

    facade.eliminar(HUESPED);

    expect(facade.accionando()).toBeNull();
    expect(toast.error).toHaveBeenCalled();
  });
});
